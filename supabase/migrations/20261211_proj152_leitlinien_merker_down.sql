-- Rückweg für 20261211_proj152_leitlinien_merker.sql (PROJ-152)
-- ACHTUNG: Löscht alle angehefteten und zuletzt geöffneten Leitlinien aller Lehrkräfte.
DROP FUNCTION IF EXISTS public.leitlinie_geoeffnet(text);
DROP FUNCTION IF EXISTS public.leitlinie_anheften(text, boolean);
DROP TABLE IF EXISTS public.leitlinien_merker;
