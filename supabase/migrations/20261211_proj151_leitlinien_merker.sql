-- PROJ-151: Leitlinien finden – „Angeheftet“ und „Zuletzt geöffnet“ je Person
--
-- Eine Zeile je Person und Leitlinie. Der INHALT der Leitlinien steht fest in der App;
-- hier steht nur, was die Person selbst gemerkt hat. Privat: nur die eigenen Zeilen,
-- nur mit Lehrer-Rolle. Beim Löschen des Kontos verschwindet alles (ON DELETE CASCADE, PROJ-60).
--
--   angeheftet_am  gesetzt = angeheftet (höchstens 10 je Person)
--   zuletzt_am     zuletzt geöffnet; nur die letzten 5 Zeitpunkte bleiben (auch Angeheftetes zählt mit,
--                  bleibt als angeheftet aber immer erhalten)
--
-- Fehlercodes: LLM01 ungültige Kennung (400), LLM02 schon 10 angeheftet (409)
-- Rückweg: 20261211_proj151_leitlinien_merker_down.sql

CREATE TABLE IF NOT EXISTS public.leitlinien_merker (
  owner_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  leitlinie     text NOT NULL CHECK (leitlinie ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  angeheftet_am timestamptz,
  zuletzt_am    timestamptz,
  PRIMARY KEY (owner_id, leitlinie)
);

ALTER TABLE public.leitlinien_merker ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.leitlinien_merker FROM anon;

CREATE POLICY "leitlinien_merker: eigene lesen" ON public.leitlinien_merker
  FOR SELECT USING (owner_id = auth.uid() AND public.has_teacher_role());
CREATE POLICY "leitlinien_merker: eigene anlegen" ON public.leitlinien_merker
  FOR INSERT WITH CHECK (owner_id = auth.uid() AND public.has_teacher_role());
CREATE POLICY "leitlinien_merker: eigene ändern" ON public.leitlinien_merker
  FOR UPDATE USING (owner_id = auth.uid() AND public.has_teacher_role())
  WITH CHECK (owner_id = auth.uid() AND public.has_teacher_role());
CREATE POLICY "leitlinien_merker: eigene löschen" ON public.leitlinien_merker
  FOR DELETE USING (owner_id = auth.uid() AND public.has_teacher_role());

-- ── Anheften / Lösen (gewünschter Zustand, idempotent; läuft mit den Rechten der Person) ──
CREATE OR REPLACE FUNCTION public.leitlinie_anheften(p_leitlinie text, p_angeheftet boolean)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_anzahl int;
BEGIN
  IF p_leitlinie IS NULL OR p_leitlinie !~ '^[a-z0-9][a-z0-9-]{0,79}$' OR p_angeheftet IS NULL THEN
    RAISE EXCEPTION 'Diese Leitlinie gibt es nicht.' USING ERRCODE = 'LLM01';
  END IF;

  IF p_angeheftet THEN
    -- Sperre je Person, damit zwei gleichzeitige Anfragen die Grenze nicht umgehen
    PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':leitlinien', 0));
    IF NOT EXISTS (SELECT 1 FROM leitlinien_merker
                    WHERE owner_id = auth.uid() AND leitlinie = p_leitlinie AND angeheftet_am IS NOT NULL) THEN
      SELECT count(*) INTO v_anzahl FROM leitlinien_merker
       WHERE owner_id = auth.uid() AND angeheftet_am IS NOT NULL;
      IF v_anzahl >= 10 THEN
        RAISE EXCEPTION 'Du hast schon 10 Leitlinien angeheftet. Löse zuerst eine.' USING ERRCODE = 'LLM02';
      END IF;
    END IF;
    INSERT INTO leitlinien_merker (owner_id, leitlinie, angeheftet_am)
    VALUES (auth.uid(), p_leitlinie, now())
    ON CONFLICT (owner_id, leitlinie) DO UPDATE
      SET angeheftet_am = COALESCE(leitlinien_merker.angeheftet_am, EXCLUDED.angeheftet_am);
  ELSE
    UPDATE leitlinien_merker SET angeheftet_am = NULL
     WHERE owner_id = auth.uid() AND leitlinie = p_leitlinie;
    -- Zeile ohne Inhalt aufräumen
    DELETE FROM leitlinien_merker
     WHERE owner_id = auth.uid() AND leitlinie = p_leitlinie AND angeheftet_am IS NULL AND zuletzt_am IS NULL;
  END IF;
  RETURN p_angeheftet;
END;
$$;

-- ── Geöffnet: „Zuletzt geöffnet“ nachführen, nur die letzten 5 behalten ──────
CREATE OR REPLACE FUNCTION public.leitlinie_geoeffnet(p_leitlinie text)
RETURNS void
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF p_leitlinie IS NULL OR p_leitlinie !~ '^[a-z0-9][a-z0-9-]{0,79}$' THEN
    RAISE EXCEPTION 'Diese Leitlinie gibt es nicht.' USING ERRCODE = 'LLM01';
  END IF;

  INSERT INTO leitlinien_merker (owner_id, leitlinie, zuletzt_am)
  VALUES (auth.uid(), p_leitlinie, now())
  ON CONFLICT (owner_id, leitlinie) DO UPDATE SET zuletzt_am = EXCLUDED.zuletzt_am;

  -- Alles jenseits der letzten 5: Zeitpunkt löschen; Angeheftetes bleibt, Leeres verschwindet
  UPDATE leitlinien_merker SET zuletzt_am = NULL
   WHERE owner_id = auth.uid() AND zuletzt_am IS NOT NULL AND leitlinie NOT IN (
     SELECT leitlinie FROM leitlinien_merker
      WHERE owner_id = auth.uid() AND zuletzt_am IS NOT NULL
      ORDER BY zuletzt_am DESC LIMIT 5);
  DELETE FROM leitlinien_merker
   WHERE owner_id = auth.uid() AND angeheftet_am IS NULL AND zuletzt_am IS NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.leitlinie_anheften(text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.leitlinie_geoeffnet(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leitlinie_anheften(text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leitlinie_geoeffnet(text) TO authenticated;

COMMENT ON TABLE public.leitlinien_merker IS
  'PROJ-151: Angeheftete und zuletzt geöffnete Leitlinien je Konto. Privat; Inhalte der Leitlinien stehen in der App.';
