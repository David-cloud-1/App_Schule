-- Rückweg zu 20261216_proj160_duell_gegner_finden.sql
DROP INDEX IF EXISTS public.idx_duels_open_challenges;
DROP INDEX IF EXISTS public.uq_duels_one_open_challenge;
ALTER TABLE public.duels DROP CONSTRAINT IF EXISTS duels_match_kind_check;
ALTER TABLE public.duels DROP COLUMN IF EXISTS match_kind;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS duel_challenges_allowed;
