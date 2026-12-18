-- Probe zu 20261218_proj162_betriebsbesuche.sql – NACH der Migration im SQL-Editor ausführen.
-- Sie ändert nichts dauerhaft und endet ABSICHTLICH mit einem Fehler „PROBE-ERGEBNIS“.
-- Nur der Text hinter „PROBE-ERGEBNIS“ zählt.
DO $$
DECLARE
  tabelle boolean;
  rls_an boolean;
  spalte_schalter boolean;
  schalter_standard text;
  spalte_gesehen boolean;
  funktion boolean;
  angemeldet_liest boolean;
  angemeldet_schreibt boolean;
  angemeldet_schreibt_schalter boolean;
  angemeldet_zaehlt boolean;
  eintragen_funktion boolean;
  angemeldet_traegt_ein boolean;
  a uuid;
  b uuid;
  falsche_reaktion_abgelehnt boolean := false;
  selbst_abgelehnt boolean := false;
  doppelt_abgelehnt boolean := false;
BEGIN
  SELECT to_regclass('public.betrieb_besuche') IS NOT NULL INTO tabelle;
  SELECT relrowsecurity FROM pg_class WHERE oid = 'public.betrieb_besuche'::regclass INTO rls_an;
  SELECT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'betrieb_besuche_erlaubt') INTO spalte_schalter;
  SELECT column_default INTO schalter_standard FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'betrieb_besuche_erlaubt';
  SELECT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'betrieb_besucher_gesehen_at') INTO spalte_gesehen;
  SELECT to_regprocedure('public.betrieb_platziert_anzahl(uuid[])') IS NOT NULL INTO funktion;
  SELECT has_table_privilege('authenticated', 'public.betrieb_besuche', 'SELECT') INTO angemeldet_liest;
  SELECT has_table_privilege('authenticated', 'public.betrieb_besuche', 'INSERT') INTO angemeldet_schreibt;
  SELECT has_column_privilege('authenticated', 'public.profiles', 'betrieb_besuche_erlaubt', 'UPDATE') INTO angemeldet_schreibt_schalter;
  SELECT has_function_privilege('authenticated', 'public.betrieb_platziert_anzahl(uuid[])', 'EXECUTE') INTO angemeldet_zaehlt;

  SELECT to_regprocedure('public.betrieb_besuch_eintragen(uuid, uuid, date, timestamptz, integer, boolean, text)') IS NOT NULL INTO eintragen_funktion;
  SELECT has_function_privilege('authenticated', 'public.betrieb_besuch_eintragen(uuid, uuid, date, timestamptz, integer, boolean, text)', 'EXECUTE') INTO angemeldet_traegt_ein;

  SELECT id INTO a FROM auth.users ORDER BY created_at LIMIT 1;
  SELECT id INTO b FROM auth.users ORDER BY created_at OFFSET 1 LIMIT 1;

  BEGIN
    INSERT INTO public.betrieb_besuche (besucher_id, besitzer_id, tag, reaktion) VALUES (a, b, current_date, 'herz');
  EXCEPTION WHEN check_violation THEN falsche_reaktion_abgelehnt := true;
  END;
  BEGIN
    INSERT INTO public.betrieb_besuche (besucher_id, besitzer_id, tag) VALUES (a, a, current_date);
  EXCEPTION WHEN check_violation THEN selbst_abgelehnt := true;
  END;
  BEGIN
    INSERT INTO public.betrieb_besuche (besucher_id, besitzer_id, tag, reaktion) VALUES (a, b, current_date, 'feuer');
    INSERT INTO public.betrieb_besuche (besucher_id, besitzer_id, tag, reaktion) VALUES (a, b, current_date, 'wow');
  EXCEPTION WHEN unique_violation THEN doppelt_abgelehnt := true;
  END;

  RAISE EXCEPTION 'PROBE-ERGEBNIS: tabelle=% (soll true), rls_an=% (soll true), spalte_schalter=% (soll true), schalter_standard=% (soll true), spalte_gesehen=% (soll true), funktion=% (soll true), angemeldet_liest=% (soll false), angemeldet_schreibt=% (soll false), angemeldet_schreibt_schalter=% (soll false), angemeldet_zaehlt=% (soll false), falsche_reaktion_abgelehnt=% (soll true), selbst_abgelehnt=% (soll true), zweiter_eintrag_am_tag_abgelehnt=% (soll true), eintragen_funktion=% (soll true), angemeldet_traegt_ein=% (soll false)',
    tabelle, rls_an, spalte_schalter, schalter_standard, spalte_gesehen, funktion, angemeldet_liest, angemeldet_schreibt,
    angemeldet_schreibt_schalter, angemeldet_zaehlt, falsche_reaktion_abgelehnt, selbst_abgelehnt, doppelt_abgelehnt,
    eintragen_funktion, angemeldet_traegt_ein;
END $$;
