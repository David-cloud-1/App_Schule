-- PROJ-155: Teilen auf einen Blick – „Rückgängig“ nach dem Abschalten eines Links.
--
-- Schaltet die Besitzerin oder der Besitzer einen eigenen Link ab, bietet der Toast
-- 10 Sekunden lang „Rückgängig“. Dann soll DERSELBE Link wieder gehen (verschickte
-- Adressen bleiben gültig, die Aufrufe bleiben).
--
-- Grenzen (alle in der Datenbank, nicht nur in der Oberfläche):
--  • nur eigene Links (owner_id), nur selbst abgeschaltete (abgeschaltet_von = owner),
--    also nie nach Abschaltung durch den Super-Admin, durch Rollenentzug oder durch
--    den Regal-Abgleich;
--  • nur Links am eigenen Material (freigabe_id IS NULL), nicht Links aus dem Regal;
--  • nur bis 2 Minuten nach dem Abschalten;
--  • nur wenn für Material und Art kein anderer Link aktiv ist (höchstens einer);
--  • das Material muss noch fertig und im passenden Format sein.
--
-- Rückweg: 20261214_proj155_link_wieder_an_down.sql

CREATE OR REPLACE FUNCTION public.link_wieder_an(p_ablauf_id uuid, p_art text, p_code text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  a     werkzeug_ablaeufe%ROWTYPE;
  v_id  uuid;
BEGIN
  PERFORM public.link_art_pruefen(p_art);
  IF v_uid IS NULL OR NOT public.has_teacher_role() THEN
    RAISE EXCEPTION 'Nicht erlaubt.' USING ERRCODE = '42501';
  END IF;
  IF p_code IS NULL OR p_code !~ '^[0-9a-f]{48}$' THEN
    RAISE EXCEPTION 'Dieser Link lässt sich nicht mehr zurückholen.' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO a FROM werkzeug_ablaeufe
   WHERE id = p_ablauf_id AND owner_id = v_uid AND status = 'fertig' AND ergebnis IS NOT NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dieses Material gibt es nicht mehr oder es ist noch nicht fertig.' USING ERRCODE = 'P0002';
  END IF;
  IF p_art = 'azubis' AND NOT (a.ergebnis->>'format' = 'seite' AND lower(coalesce(a.ergebnis->>'dateiname', '')) LIKE '%.html') THEN
    RAISE EXCEPTION 'Einen Link für Azubis gibt es nur bei der Interaktiven Seite.' USING ERRCODE = 'P0001';
  END IF;
  IF p_art = 'loesungen' AND NOT public.link_loesungen_moeglich(a) THEN
    RAISE EXCEPTION 'Einen Lösungslink gibt es nur bei Interaktiven Seiten mit gespeichertem Inhalt.' USING ERRCODE = 'P0001';
  END IF;

  -- Schon wieder an (z. B. doppelt getippt): derselbe Link ist aktiv, nichts zu tun
  IF EXISTS (
    SELECT 1 FROM werkzeug_links
     WHERE ablauf_id = p_ablauf_id AND owner_id = v_uid AND art = p_art AND abgeschaltet_am IS NULL AND code = p_code
  ) THEN
    RETURN public.link_lesen(p_ablauf_id, p_art);
  END IF;

  -- Ein anderer Link ist inzwischen aktiv: höchstens einer je Art, der neue gilt
  IF EXISTS (
    SELECT 1 FROM werkzeug_links
     WHERE ablauf_id = p_ablauf_id AND owner_id = v_uid AND art = p_art AND abgeschaltet_am IS NULL
  ) THEN
    RAISE EXCEPTION 'Es gibt schon einen neuen Link. Der alte lässt sich nicht mehr zurückholen.' USING ERRCODE = 'P0001';
  END IF;

  UPDATE werkzeug_links
     SET abgeschaltet_am = NULL, abgeschaltet_von = NULL
   WHERE code = p_code
     AND ablauf_id = p_ablauf_id
     AND owner_id = v_uid
     AND art = p_art
     AND freigabe_id IS NULL
     AND abgeschaltet_von = v_uid
     AND abgeschaltet_am IS NOT NULL
     AND abgeschaltet_am > now() - interval '2 minutes'
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Dieser Link lässt sich nicht mehr zurückholen.' USING ERRCODE = 'P0001';
  END IF;

  RETURN public.link_lesen(p_ablauf_id, p_art);
END;
$$;

REVOKE ALL ON FUNCTION public.link_wieder_an(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_wieder_an(uuid, text, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
