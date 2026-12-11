-- Rückweg zu 20261211_proj18_push_lauf_protokoll.sql: entfernt das Lauf-Protokoll.
-- Folge: Der Cron-Job schreibt nichts mehr mit (er läuft weiter, Fehler beim Schreiben werden ignoriert).
DROP TABLE IF EXISTS public.push_lauf_protokoll;
