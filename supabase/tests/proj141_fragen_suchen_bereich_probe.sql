-- PROJ-141: Probe nach der Migration 20261202c (nur lesend). Erwartet: alle drei Spalten true.
SELECT
  to_regprocedure('public.fragen_suchen_im_bereich(jsonb,uuid[],uuid[])') IS NOT NULL AS vorhanden,
  NOT has_function_privilege('anon', 'public.fragen_suchen_im_bereich(jsonb,uuid[],uuid[])', 'EXECUTE') AS anon_gesperrt,
  has_function_privilege('authenticated', 'public.fragen_suchen_im_bereich(jsonb,uuid[],uuid[])', 'EXECUTE') AS angemeldet_darf;
