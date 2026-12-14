-- PROJ-159: Duell – Grundablauf (asynchron).
-- Rein additiv: zwei neue Tabellen und eine Abrechnungs-Funktion. Der bestehende
-- Code bleibt unberührt. Rückweg: 20261215_proj159_duell_down.sql
--
-- 1. duels       – ein Duell: Bereich, Fach, beide Spieler, eingefrorene Fragen
--                  (MIT Lösungen), Frist, Ausgang.
-- 2. duel_plays  – die Runde eines Spielers: Antworten mit Server-Zeiten, Punkte,
--                  Belohnung.
--    Beide Tabellen: RLS an, KEINE Richtlinie, alle Rechte für anon/authenticated
--    entzogen – wie der Rundenzettel (PROJ-129), weil hier Lösungen und die
--    Punkte des Gegners liegen. Nur der Server mit dem Service-Schlüssel greift zu
--    und gibt jedem Spieler nur das Erlaubte heraus.
-- 3. duel_settle – rechnet ein Duell in EINEM Schritt ab (Sieger, XP, Münzen,
--                  Lernsitzung + Antworten, Tagesgrenzen). Zweiter Aufruf tut nichts.

-- ─── 1. duels ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.duels (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id  uuid NOT NULL REFERENCES public.departments(id),
  subject_id     uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  challenger_id  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- leer, solange niemand den Link angenommen hat
  opponent_id    uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  -- zufällig, ohne Namen; Teil des Einladungslinks
  invite_code    text NOT NULL UNIQUE CHECK (invite_code ~ '^[A-Za-z0-9_-]{16,64}$'),
  -- die 5 Fragen, eingefroren beim Start (mit Lösung und Erklärung)
  questions      jsonb NOT NULL CHECK (jsonb_typeof(questions) = 'array'),
  -- preparing = Herausforderer spielt noch · open = wartet auf Gegner · finished = abgerechnet
  status         text NOT NULL DEFAULT 'preparing' CHECK (status IN ('preparing', 'open', 'finished')),
  -- played = beide gespielt · walkover = Gegner hat nicht gespielt · unclaimed = niemand hat angenommen
  end_kind       text CHECK (end_kind IN ('played', 'walkover', 'unclaimed')),
  -- leer bei Unentschieden und bei „unclaimed“
  winner_id      uuid,
  created_at     timestamptz NOT NULL DEFAULT now(),
  open_at        timestamptz,
  deadline_at    timestamptz,
  accepted_at    timestamptz,
  finished_at    timestamptz,
  CONSTRAINT duels_not_self CHECK (opponent_id IS NULL OR opponent_id <> challenger_id),
  CONSTRAINT duels_finished_has_kind CHECK (status <> 'finished' OR end_kind IS NOT NULL),
  CONSTRAINT duels_open_has_deadline CHECK (status = 'preparing' OR deadline_at IS NOT NULL)
);

ALTER TABLE public.duels ENABLE ROW LEVEL SECURITY;
-- Bewusst keine Richtlinie: die Zeile enthält Lösungen.
REVOKE ALL ON public.duels FROM anon, authenticated;

-- Je Paar höchstens ein laufendes Duell pro Richtung
CREATE UNIQUE INDEX IF NOT EXISTS uq_duels_open_pair
  ON public.duels (challenger_id, opponent_id)
  WHERE status IN ('preparing', 'open') AND opponent_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_duels_challenger ON public.duels (challenger_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_duels_opponent   ON public.duels (opponent_id, status, created_at DESC) WHERE opponent_id IS NOT NULL;
-- nächtlicher Lauf: fällige Duelle finden
CREATE INDEX IF NOT EXISTS idx_duels_due        ON public.duels (status, deadline_at) WHERE status <> 'finished';

-- ─── 2. duel_plays ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.duel_plays (
  duel_id        uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  user_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role           text NOT NULL CHECK (role IN ('challenger', 'opponent')),
  -- je Frage: index, served_at, answered_at, option_id, correct, ms, points, timed_out
  answers        jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(answers) = 'array'),
  current_index  smallint NOT NULL DEFAULT 0 CHECK (current_index BETWEEN 0 AND 20),
  -- wann die aktuelle Frage ausgeliefert wurde (Server-Zeit); leer = noch nicht
  served_at      timestamptz,
  started_at     timestamptz,
  finished_at    timestamptz,
  points         integer CHECK (points IS NULL OR points >= 0),
  version        integer NOT NULL DEFAULT 0,
  outcome        text CHECK (outcome IN ('win', 'draw', 'loss', 'walkover', 'unclaimed')),
  -- pending = noch nicht abgerechnet · granted = belohnt · limited = Tagesgrenze erreicht
  reward_status  text NOT NULL DEFAULT 'pending' CHECK (reward_status IN ('pending', 'granted', 'limited')),
  reward_day     date,
  xp_awarded     integer NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  coins_awarded  integer NOT NULL DEFAULT 0 CHECK (coins_awarded >= 0),
  session_id     uuid REFERENCES public.quiz_sessions(id) ON DELETE SET NULL,
  -- wann der Spieler das Ergebnis gesehen hat (Karte „Ergebnis ist da“ auf „Heute“)
  result_seen_at timestamptz,
  PRIMARY KEY (duel_id, user_id),
  CONSTRAINT duel_plays_one_per_role UNIQUE (duel_id, role)
);

ALTER TABLE public.duel_plays ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.duel_plays FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS idx_duel_plays_user ON public.duel_plays (user_id);
-- Tagesgrenze zählen
CREATE INDEX IF NOT EXISTS idx_duel_plays_rewarded
  ON public.duel_plays (user_id, reward_day) WHERE reward_status = 'granted';

-- ─── 3. duel_settle ─────────────────────────────────────────────────────────
-- Rechnet ein Duell ab. p_end_kind entscheidet der Server (TypeScript) vorher:
--   played    – beide Runden sind beendet
--   walkover  – Gegner eingetragen, hat aber nicht (rechtzeitig) begonnen
--   unclaimed – niemand hat angenommen
-- p_rules (aus src/lib/duell.ts, eine Quelle für alle Zahlen):
--   { "xp_per_correct": 10, "coins_per_correct": 1, "daily_limit": 5, "pair_limit": 2,
--     "outcome": { "win": {"xp":20,"coins":15}, "draw": {...}, "loss": {...},
--                  "walkover": {...}, "unclaimed": {"xp":0,"coins":0} } }
-- Rückgabe: 'settled' | 'already' | 'missing'
CREATE OR REPLACE FUNCTION public.duel_settle(p_duel_id uuid, p_end_kind text, p_rules jsonb)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  d          public.duels%ROWTYPE;
  p          public.duel_plays%ROWTYPE;
  v_today    date := (now() AT TIME ZONE 'Europe/Berlin')::date;
  v_c_points integer;
  v_o_points integer;
  v_winner   uuid;
  v_other    uuid;
  v_outcome  text;
  v_correct  integer;
  v_total    integer;
  v_day      integer;
  v_pair     integer;
  v_xp       integer;
  v_coins    integer;
  v_status   text;
  v_session  uuid;
BEGIN
  IF p_end_kind NOT IN ('played', 'walkover', 'unclaimed') THEN
    RAISE EXCEPTION 'INVALID_END_KIND' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO d FROM public.duels WHERE id = p_duel_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  IF d.status = 'finished' THEN RETURN 'already'; END IF;
  IF d.status <> 'open' THEN RAISE EXCEPTION 'DUEL_NOT_OPEN' USING ERRCODE = '55000'; END IF;

  SELECT points INTO v_c_points FROM public.duel_plays
   WHERE duel_id = d.id AND role = 'challenger' AND finished_at IS NOT NULL;
  IF v_c_points IS NULL THEN RAISE EXCEPTION 'CHALLENGER_NOT_FINISHED' USING ERRCODE = '55000'; END IF;

  IF p_end_kind = 'played' THEN
    SELECT points INTO v_o_points FROM public.duel_plays
     WHERE duel_id = d.id AND role = 'opponent' AND finished_at IS NOT NULL;
    IF v_o_points IS NULL THEN RAISE EXCEPTION 'OPPONENT_NOT_FINISHED' USING ERRCODE = '55000'; END IF;
    v_winner := CASE WHEN v_c_points > v_o_points THEN d.challenger_id
                     WHEN v_o_points > v_c_points THEN d.opponent_id END;
  ELSIF p_end_kind = 'walkover' THEN
    IF d.opponent_id IS NULL THEN RAISE EXCEPTION 'NO_OPPONENT' USING ERRCODE = '55000'; END IF;
    v_winner := d.challenger_id;
  ELSE
    IF d.opponent_id IS NOT NULL THEN RAISE EXCEPTION 'HAS_OPPONENT' USING ERRCODE = '55000'; END IF;
    v_winner := NULL;
  END IF;

  UPDATE public.duels
     SET status = 'finished', end_kind = p_end_kind, winner_id = v_winner, finished_at = now()
   WHERE id = d.id;

  FOR p IN
    SELECT * FROM public.duel_plays
     WHERE duel_id = d.id AND finished_at IS NOT NULL AND reward_status = 'pending'
     ORDER BY role
  LOOP
    v_other := CASE WHEN p.role = 'challenger' THEN d.opponent_id ELSE d.challenger_id END;
    v_outcome := CASE
      WHEN p_end_kind = 'unclaimed' THEN 'unclaimed'
      WHEN p_end_kind = 'walkover'  THEN 'walkover'
      WHEN v_winner IS NULL         THEN 'draw'
      WHEN v_winner = p.user_id     THEN 'win'
      ELSE 'loss' END;

    SELECT count(*) FILTER (WHERE coalesce((a->>'correct')::boolean, false)), count(*)
      INTO v_correct, v_total
      FROM jsonb_array_elements(p.answers) a;
    v_total := greatest(v_total, jsonb_array_length(d.questions));

    -- Tagesgrenzen: je Spieler nacheinander zählen (gleichzeitige Abrechnungen)
    PERFORM pg_advisory_xact_lock(hashtext('duel_reward:' || p.user_id::text));
    SELECT count(*) INTO v_day FROM public.duel_plays x
     WHERE x.user_id = p.user_id AND x.reward_status = 'granted' AND x.reward_day = v_today;
    v_pair := 0;
    IF v_other IS NOT NULL THEN
      SELECT count(*) INTO v_pair
        FROM public.duel_plays x
        JOIN public.duels y ON y.id = x.duel_id
       WHERE x.user_id = p.user_id AND x.reward_status = 'granted' AND x.reward_day = v_today
         AND (CASE WHEN x.role = 'challenger' THEN y.opponent_id ELSE y.challenger_id END) = v_other;
    END IF;

    IF v_day < (p_rules->>'daily_limit')::integer AND v_pair < (p_rules->>'pair_limit')::integer THEN
      v_xp := v_correct * (p_rules->>'xp_per_correct')::integer
              + coalesce((p_rules->'outcome'->v_outcome->>'xp')::integer, 0);
      v_coins := v_correct * (p_rules->>'coins_per_correct')::integer
              + coalesce((p_rules->'outcome'->v_outcome->>'coins')::integer, 0);
      v_status := 'granted';
      -- in einem Schritt addieren (kein Lesen-dann-Schreiben)
      UPDATE public.profiles
         SET total_xp = total_xp + v_xp, coin_balance = coin_balance + v_coins
       WHERE id = p.user_id;
    ELSE
      v_xp := 0; v_coins := 0; v_status := 'limited';
    END IF;

    -- Lernsitzung + Antworten: zählen für Rangliste (Woche/Monat), Fortschritt,
    -- Lücken und Statistik wie jede andere Runde
    INSERT INTO public.quiz_sessions (user_id, subject_id, score, total, xp_earned, coins_earned)
    VALUES (p.user_id, d.subject_id, v_correct, v_total, v_xp, v_coins)
    RETURNING id INTO v_session;

    -- Nur echte Antworten (keine abgelaufenen Fragen) und nur, wenn Frage und
    -- gewählte Option noch existieren
    INSERT INTO public.quiz_answers (session_id, user_id, question_id, selected_option_id, is_correct, presentation, mistakes, answered_at)
    SELECT v_session, p.user_id, ao.question_id, ao.id, coalesce((a->>'correct')::boolean, false), 'classic', 0,
           coalesce((a->>'answered_at')::timestamptz, now())
      FROM jsonb_array_elements(p.answers) a
      JOIN public.answer_options ao ON ao.id = (a->>'option_id')::uuid
     WHERE a->>'option_id' IS NOT NULL
       AND ao.question_id = (d.questions -> ((a->>'index')::integer) ->> 'question_id')::uuid;

    UPDATE public.duel_plays
       SET outcome = v_outcome, reward_status = v_status, reward_day = v_today,
           xp_awarded = v_xp, coins_awarded = v_coins, session_id = v_session
     WHERE duel_id = p.duel_id AND user_id = p.user_id;
  END LOOP;

  RETURN 'settled';
END
$function$;

REVOKE ALL ON FUNCTION public.duel_settle(uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.duel_settle(uuid, text, jsonb) TO service_role;
