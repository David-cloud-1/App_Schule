-- Probe zu 20261211_proj18_push_lauf_protokoll.sql – NACH der Migration im SQL-Editor ausführen.
-- Endet ABSICHTLICH mit einem Fehler „PROBE-ERGEBNIS“, dadurch wird alles
-- zurückgerollt. Nur der Text hinter „PROBE-ERGEBNIS“ zählt.
DO $$
DECLARE
  rls_an boolean;
  anon_darf boolean;
  auth_darf boolean;
  ergebnis_gesperrt boolean := false;
  zeile_ok boolean;
BEGIN
  INSERT INTO public.push_lauf_protokoll (lauf, ergebnis, grund, zahlen)
  VALUES ('probe', 'gelaufen', 'Probe', '{"users": 1}'::jsonb);
  SELECT count(*) = 1 INTO zeile_ok FROM public.push_lauf_protokoll WHERE lauf = 'probe';

  -- Unbekanntes Ergebnis: muss an CHECK scheitern
  BEGIN
    INSERT INTO public.push_lauf_protokoll (lauf, ergebnis) VALUES ('probe', 'quatsch');
  EXCEPTION WHEN check_violation THEN ergebnis_gesperrt := true; END;

  SELECT relrowsecurity INTO rls_an FROM pg_class WHERE oid = 'public.push_lauf_protokoll'::regclass;
  anon_darf := has_table_privilege('anon', 'public.push_lauf_protokoll', 'SELECT');
  auth_darf := has_table_privilege('authenticated', 'public.push_lauf_protokoll', 'SELECT');

  RAISE EXCEPTION 'PROBE-ERGEBNIS: zeile_ok=% (erwartet true) · ergebnis_gesperrt=% (true) · rls_an=% (true) · anon_darf=% (false) · authenticated_darf=% (false)',
    zeile_ok, ergebnis_gesperrt, rls_an, anon_darf, auth_darf;
END $$;
