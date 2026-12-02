-- PROJ-141: Probe nach dem Einspielen von 20261202b_proj141_suche_schneller.sql
-- Nur lesend. Im SQL-Editor ausführen; jede Zeile soll ok = true zeigen.

SELECT 'fragen_suchen vorhanden' AS pruefung,
       to_regprocedure('public.fragen_suchen(jsonb)') IS NOT NULL AS ok
UNION ALL
SELECT 'anonyme Aufrufer dürfen fragen_suchen NICHT aufrufen',
       NOT has_function_privilege('anon', 'public.fragen_suchen(jsonb)', 'EXECUTE')
UNION ALL
SELECT 'angemeldete Lehrkräfte dürfen fragen_suchen aufrufen',
       has_function_privilege('authenticated', 'public.fragen_suchen(jsonb)', 'EXECUTE')
UNION ALL
SELECT 'ohne Anmeldung liefert fragen_suchen nichts',
       NOT EXISTS (SELECT 1 FROM public.fragen_suchen('[["fracht"]]'::jsonb))
UNION ALL
SELECT 'regal_liste sucht Wort für Wort (Quelltext)',
       pg_get_functiondef('public.regal_liste'::regproc) LIKE '%regexp_split_to_table%'
UNION ALL
SELECT 'Nutzer-Suche zeigt den Anzeigenamen zuerst',
       pg_get_functiondef('public.schnellsuche_nutzer'::regproc) LIKE '%coalesce(k.anzeige, k.voll)%'
UNION ALL
SELECT 'Nutzer-Suche weiter nur für den Server',
       NOT has_function_privilege('authenticated', 'public.schnellsuche_nutzer(text[], uuid[], boolean, integer)', 'EXECUTE');
