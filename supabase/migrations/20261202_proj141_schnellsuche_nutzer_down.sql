-- Rückweg zu 20261202_proj141_schnellsuche_nutzer.sql
BEGIN;
DROP FUNCTION IF EXISTS public.schnellsuche_nutzer(text[], uuid[], boolean, integer);
DROP FUNCTION IF EXISTS public.schnellsuche_falten(text);
COMMIT;
