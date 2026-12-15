-- Rücknahme von 20261219_proj161_muenzbuch_kontoloeschung.sql
ALTER TABLE public.duel_coin_ledger DROP CONSTRAINT IF EXISTS duel_coin_ledger_user_id_fkey;
