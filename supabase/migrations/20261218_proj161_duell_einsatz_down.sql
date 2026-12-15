-- Rückweg zu 20261218_proj161_duell_einsatz.sql (erst den alten Code ausliefern).
-- Erstattet zuerst alle noch festgehaltenen Einsätze laufender Duelle, damit keine
-- Münzen verloren gehen. Danach sind Einsatz und Münzprotokoll weg; schon
-- ausgezahlte Einsätze bleiben auf den Münzständen.

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT id, challenger_id FROM public.duels WHERE status <> 'finished' AND stake > 0 LOOP
    PERFORM public.duel_stake_release(r.id, r.challenger_id, false);
  END LOOP;
END $$;

DROP TRIGGER IF EXISTS duels_release_stake ON public.duels;
DROP FUNCTION IF EXISTS public.duels_release_stake_on_delete();
DROP FUNCTION IF EXISTS public.duel_stake_release(uuid, uuid, boolean);
DROP FUNCTION IF EXISTS public.duel_decline(uuid, uuid, jsonb);
DROP FUNCTION IF EXISTS public.duel_stake_pay(uuid, uuid, integer, integer);
DROP FUNCTION IF EXISTS public.duel_stake_held(uuid);
DROP FUNCTION IF EXISTS public.duel_stake_credit(uuid, uuid, integer, text);
DROP TABLE IF EXISTS public.coin_ledger;

-- Abgelehnte Duelle gelten danach als „niemand hat angenommen“
UPDATE public.duel_plays SET outcome = 'unclaimed' WHERE outcome = 'declined';
UPDATE public.duels SET end_kind = 'unclaimed' WHERE end_kind = 'declined';

ALTER TABLE public.duel_plays DROP CONSTRAINT IF EXISTS duel_plays_outcome_check;
ALTER TABLE public.duel_plays
  ADD CONSTRAINT duel_plays_outcome_check CHECK (outcome IN ('win', 'draw', 'loss', 'walkover', 'unclaimed'));
ALTER TABLE public.duel_plays DROP CONSTRAINT IF EXISTS duel_plays_stake_payout_check;
ALTER TABLE public.duel_plays DROP CONSTRAINT IF EXISTS duel_plays_stake_result_check;
ALTER TABLE public.duel_plays
  DROP COLUMN IF EXISTS stake_payout,
  DROP COLUMN IF EXISTS stake_result,
  DROP COLUMN IF EXISTS stake_paid_at;

ALTER TABLE public.duels DROP CONSTRAINT IF EXISTS duels_end_kind_check;
ALTER TABLE public.duels
  ADD CONSTRAINT duels_end_kind_check CHECK (end_kind IN ('played', 'walkover', 'unclaimed'));
DROP INDEX IF EXISTS public.idx_duels_stake_pair;
ALTER TABLE public.duels DROP CONSTRAINT IF EXISTS duels_stake_check;
ALTER TABLE public.duels DROP COLUMN IF EXISTS stake;

-- duel_settle wie in PROJ-159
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
