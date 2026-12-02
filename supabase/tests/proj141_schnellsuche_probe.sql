-- PROJ-141: Probe nach dem Einspielen von 20261202_proj141_schnellsuche_nutzer.sql
-- Nur lesend. Im SQL-Editor ausführen; jede Zeile soll ok = true zeigen.

SELECT 'Funktion vorhanden' AS pruefung,
       to_regprocedure('public.schnellsuche_nutzer(text[], uuid[], boolean, integer)') IS NOT NULL AS ok
UNION ALL
SELECT 'angemeldete Nutzer dürfen sie NICHT aufrufen',
       NOT has_function_privilege('authenticated', 'public.schnellsuche_nutzer(text[], uuid[], boolean, integer)', 'EXECUTE')
UNION ALL
SELECT 'anonyme Aufrufer dürfen sie NICHT aufrufen',
       NOT has_function_privilege('anon', 'public.schnellsuche_nutzer(text[], uuid[], boolean, integer)', 'EXECUTE')
UNION ALL
SELECT 'der Server (service_role) darf sie aufrufen',
       has_function_privilege('service_role', 'public.schnellsuche_nutzer(text[], uuid[], boolean, integer)', 'EXECUTE')
UNION ALL
SELECT 'Umlaute werden gefaltet',
       public.schnellsuche_falten('Müßig ÄÖ') = 'muessig aeoe'
UNION ALL
SELECT 'ohne Wörter kein Ergebnis',
       NOT EXISTS (SELECT 1 FROM public.schnellsuche_nutzer('{}', NULL, false, 4))
UNION ALL
SELECT 'Azubi-Regel: nur Azubis mit Bereich',
       NOT EXISTS (
         SELECT 1 FROM public.schnellsuche_nutzer(ARRAY['e'], NULL, true, 40) s
         JOIN profiles p ON p.id = s.id
         WHERE p.role <> 'student' OR p.department_id IS NULL
       )
UNION ALL
SELECT 'E-Mail nur ohne Namen',
       NOT EXISTS (SELECT 1 FROM public.schnellsuche_nutzer(ARRAY['e'], NULL, false, 40) WHERE name IS NOT NULL AND email IS NOT NULL);
