-- PROJ-162: Betriebe besuchen & reagieren.
-- Rein ergänzend: eine neue Tabelle, zwei Spalten an profiles, eine Zähl-Funktion.
-- Der bisherige Code läuft mit dieser Migration unverändert weiter.
-- Rückweg: 20261218_proj162_betriebsbesuche_down.sql

-- ─── 1. Besuche (ein Eintrag je Besucher, Betrieb und Berliner Tag) ─────────
-- Die Reaktion steht im selben Eintrag: So gibt es nie zwei Reaktionen am Tag,
-- und ein Besuch ohne Reaktion zählt trotzdem. Kein Freitext-Feld.
-- Beide Personen hängen an auth.users: Kontolöschung (PROJ-60) entfernt die
-- Einträge in beide Richtungen von selbst.
CREATE TABLE IF NOT EXISTS public.betrieb_besuche (
  besucher_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  besitzer_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tag              date        NOT NULL,
  reaktion         text,
  erster_besuch_at timestamptz NOT NULL DEFAULT now(),
  letzter_besuch_at timestamptz NOT NULL DEFAULT now(),
  reaktion_at      timestamptz,
  PRIMARY KEY (besucher_id, besitzer_id, tag),
  CONSTRAINT betrieb_besuche_reaktion_check CHECK (reaktion IS NULL OR reaktion IN ('daumen', 'feuer', 'wow', 'lkw')),
  CONSTRAINT betrieb_besuche_nicht_selbst CHECK (besucher_id <> besitzer_id)
);

COMMENT ON TABLE public.betrieb_besuche IS
  'PROJ-162: Besuche fremder Betriebe/Resorts mit fester Reaktion. Nur über den Server (Service-Schlüssel); nach 30 Tagen gelöscht.';

-- Besitzer-Karte und -Liste: Besuche der letzten 7 Tage, neueste zuerst
CREATE INDEX IF NOT EXISTS idx_betrieb_besuche_besitzer
  ON public.betrieb_besuche (besitzer_id, tag DESC, letzter_besuch_at DESC);

-- Aufräumen nach 30 Tagen
CREATE INDEX IF NOT EXISTS idx_betrieb_besuche_tag
  ON public.betrieb_besuche (tag);

-- Der Browser darf die Tabelle weder lesen noch schreiben (wie bei Duellen).
-- RLS an und keine Policy = für anon/authenticated ist alles gesperrt.
ALTER TABLE public.betrieb_besuche ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.betrieb_besuche FROM anon, authenticated;

-- ─── 2. Profil: Schalter und „Besucherliste zuletzt geöffnet“ ──────────────
-- Geschrieben nur über den Server; kein Spaltenrecht für angemeldete Nutzer.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS betrieb_besuche_erlaubt boolean NOT NULL DEFAULT true;
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS betrieb_besucher_gesehen_at timestamptz;

COMMENT ON COLUMN public.profiles.betrieb_besuche_erlaubt IS
  'PROJ-162: Andere dürfen meinen Betrieb ansehen. Nur über /api/profile/betrieb-besuche (Service-Schlüssel).';
COMMENT ON COLUMN public.profiles.betrieb_besucher_gesehen_at IS
  'PROJ-162: Zeitpunkt, an dem die Besucherliste zuletzt geöffnet wurde (Marke „Neu“).';

-- ─── 3. Platzierte Gegenstände je Person zählen ────────────────────────────
-- Für „besuchbar ab 5 Gegenständen“ in der Rangliste, ohne alle Platzierungen
-- in den Server zu laden.
CREATE OR REPLACE FUNCTION public.betrieb_platziert_anzahl(p_ids uuid[])
RETURNS TABLE (user_id uuid, anzahl integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT bp.user_id, count(*)::integer
    FROM public.betrieb_platzierungen bp
   WHERE bp.user_id = ANY (p_ids)
   GROUP BY bp.user_id;
$$;

REVOKE ALL ON FUNCTION public.betrieb_platziert_anzahl(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.betrieb_platziert_anzahl(uuid[]) TO service_role;

-- ─── 4. Besuch eintragen, mit Tagesgrenze ohne Wettlauf ────────────────────
-- Zählen und Schreiben passieren unter einer Sperre je Besucher und Tag. So
-- können gleichzeitige Aufrufe (viele Tabs, Skript) die Grenze nicht überholen.
-- Ein erneuter Besuch desselben Betriebs am selben Tag zählt nicht neu.
-- p_reaktion_setzen = false: nur „zuletzt besucht“, die Reaktion bleibt.
-- p_reaktion_setzen = true: Reaktion setzen, ersetzen oder (NULL) zurücknehmen.
-- Antwort: 'ok' oder 'genug'.
CREATE OR REPLACE FUNCTION public.betrieb_besuch_eintragen(
  p_besucher uuid,
  p_besitzer uuid,
  p_tag date,
  p_zeit timestamptz,
  p_max integer,
  p_reaktion_setzen boolean,
  p_reaktion text
)
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_anzahl integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('betrieb_besuch:' || p_besucher::text || ':' || p_tag::text, 0));

  IF NOT EXISTS (
    SELECT 1 FROM public.betrieb_besuche
     WHERE besucher_id = p_besucher AND besitzer_id = p_besitzer AND tag = p_tag
  ) THEN
    SELECT count(*) INTO v_anzahl FROM public.betrieb_besuche
     WHERE besucher_id = p_besucher AND tag = p_tag;
    IF v_anzahl >= p_max THEN
      RETURN 'genug';
    END IF;
  END IF;

  INSERT INTO public.betrieb_besuche
    (besucher_id, besitzer_id, tag, erster_besuch_at, letzter_besuch_at, reaktion, reaktion_at)
  VALUES (
    p_besucher, p_besitzer, p_tag, p_zeit, p_zeit,
    CASE WHEN p_reaktion_setzen THEN p_reaktion END,
    CASE WHEN p_reaktion_setzen AND p_reaktion IS NOT NULL THEN p_zeit END
  )
  ON CONFLICT (besucher_id, besitzer_id, tag) DO UPDATE SET
    letzter_besuch_at = EXCLUDED.letzter_besuch_at,
    reaktion    = CASE WHEN p_reaktion_setzen THEN EXCLUDED.reaktion    ELSE public.betrieb_besuche.reaktion    END,
    reaktion_at = CASE WHEN p_reaktion_setzen THEN EXCLUDED.reaktion_at ELSE public.betrieb_besuche.reaktion_at END;

  RETURN 'ok';
END;
$$;

REVOKE ALL ON FUNCTION public.betrieb_besuch_eintragen(uuid, uuid, date, timestamptz, integer, boolean, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.betrieb_besuch_eintragen(uuid, uuid, date, timestamptz, integer, boolean, text)
  TO service_role;
