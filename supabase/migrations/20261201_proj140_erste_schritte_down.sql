-- Rückweg für 20261201_proj140_erste_schritte.sql (PROJ-140)
-- ACHTUNG: Der gemerkte Stand der ersten Schritte und „zuletzt bearbeitet“ gehen verloren.
BEGIN;
DROP INDEX IF EXISTS public.graded_assessments_entwuerfe_idx;
DROP TRIGGER IF EXISTS graded_assessments_touch ON public.graded_assessments;
DROP FUNCTION IF EXISTS public.graded_assessments_touch();
ALTER TABLE public.graded_assessments DROP COLUMN IF EXISTS last_edited_at;
DROP TABLE IF EXISTS public.erste_schritte;
DROP FUNCTION IF EXISTS public.erste_schritte_bleiben();
COMMIT;
