-- PROJ-160: Duell – Gegner finden (Zufallsgegner, offene Herausforderung,
-- Rangliste, „Gegner suchen“).
-- Rein ergänzend: eine Spalte an duels, eine an profiles, zwei Indizes. Der
-- Code von PROJ-159 läuft mit dieser Migration unverändert weiter.
-- Rückweg: 20261216_proj160_duell_gegner_finden_down.sql

-- ─── 1. Wie der Gegner gefunden wurde ───────────────────────────────────────
-- link   = Einladungslink (PROJ-159)
-- direct = direkt gegen eine Person (Revanche, Zuletzt gespielt, Rangliste, Suche)
-- random = Zufallsgegner
-- open   = offene Herausforderung (erscheint in der Liste des Bereichs)
ALTER TABLE public.duels
  ADD COLUMN IF NOT EXISTS match_kind text NOT NULL DEFAULT 'link';

ALTER TABLE public.duels
  DROP CONSTRAINT IF EXISTS duels_match_kind_check;
ALTER TABLE public.duels
  ADD CONSTRAINT duels_match_kind_check CHECK (match_kind IN ('link', 'direct', 'random', 'open'));

-- Bestand: Duelle mit Gegner, aber ohne Annahme per Link, waren direkt
UPDATE public.duels
   SET match_kind = 'direct'
 WHERE match_kind = 'link' AND opponent_id IS NOT NULL AND accepted_at IS NULL;

-- Je Azubi höchstens eine offene Herausforderung, die noch niemand angenommen hat
CREATE UNIQUE INDEX IF NOT EXISTS uq_duels_one_open_challenge
  ON public.duels (challenger_id)
  WHERE match_kind = 'open' AND status IN ('preparing', 'open') AND opponent_id IS NULL;

-- Liste „Offene Herausforderungen“ eines Bereichs
CREATE INDEX IF NOT EXISTS idx_duels_open_challenges
  ON public.duels (department_id, deadline_at)
  WHERE match_kind = 'open' AND status = 'open' AND opponent_id IS NULL;

-- ─── 2. „Andere dürfen mich herausfordern“ ──────────────────────────────────
-- Standard an. Geschrieben nur über den Server (Service-Schlüssel); die
-- Spaltenrechte für angemeldete Nutzer bleiben unverändert (kein GRANT).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS duel_challenges_allowed boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.profiles.duel_challenges_allowed IS
  'PROJ-160: Andere dürfen mich direkt oder als Zufallsgegner herausfordern. Nur über /api/profile/duelle (Service-Schlüssel).';
