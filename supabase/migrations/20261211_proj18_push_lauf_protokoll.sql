-- PROJ-18 Nachtrag: Lauf-Protokoll für den Erinnerungs-Cron
--
-- Bis 2026-12-11 wurde keine einzige Erinnerung verschickt, und warum, war nicht
-- feststellbar (die Vercel-Logs halten im Hobby-Tarif nur eine Stunde). Jeder
-- Aufruf des Cron-Jobs hinterlässt jetzt eine Zeile: wann, welcher Eintrag,
-- ob er lief, warum nicht, und die Zahlen des Laufs. Keine Namen, keine Inhalte.
--
-- Nur die Service-Rolle sieht die Tabelle (RLS an, bewusst ohne Policy).
-- Rein additiv; Rückweg: 20261211_proj18_push_lauf_protokoll_down.sql

CREATE TABLE IF NOT EXISTS public.push_lauf_protokoll (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  -- welcher Cron-Eintrag (?lauf=17utc …) oder „unbekannt“
  lauf       text NOT NULL DEFAULT 'unbekannt' CHECK (char_length(lauf) <= 40),
  -- 'gelaufen' | 'kein-termin' | 'abgelehnt' | 'schluessel-fehlen' | 'fehler'
  ergebnis   text NOT NULL CHECK (ergebnis IN ('gelaufen', 'kein-termin', 'abgelehnt', 'schluessel-fehlen', 'fehler')),
  -- kurzer Grund, z. B. Fehlertext oder Berliner Uhrzeit bei „kein-termin“
  grund      text CHECK (char_length(grund) <= 300),
  -- Zahlen des Versand-Jobs (users, sentUsers, devicesOk, skipped …)
  zahlen     jsonb
);

CREATE INDEX IF NOT EXISTS push_lauf_protokoll_created_idx ON public.push_lauf_protokoll (created_at DESC);

ALTER TABLE public.push_lauf_protokoll ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_lauf_protokoll FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.push_lauf_protokoll TO service_role;
