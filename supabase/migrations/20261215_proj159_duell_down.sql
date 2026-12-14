-- Rückweg zu 20261215_proj159_duell.sql
-- Achtung: löscht alle Duelle. Bereits verbuchte XP, Münzen und Lernsitzungen bleiben.
DROP FUNCTION IF EXISTS public.duel_settle(uuid, text, jsonb);
DROP TABLE IF EXISTS public.duel_plays;
DROP TABLE IF EXISTS public.duels;
