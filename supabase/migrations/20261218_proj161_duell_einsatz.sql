-- PROJ-161, Schritt 2: Duell mit Einsatz (Frachtmünzen setzen, Sieger nimmt alles).
--
-- Rein ergänzend: Spalten an duels, ein neues Münzprotokoll, zwei neue
-- Funktionen, eine Sicherung beim Löschen und eine erweiterte Abrechnung.
-- Code von PROJ-159/160 läuft mit dieser Migration unverändert weiter
-- (Einsatz 0 = alles wie bisher). VOR dem Ausliefern des Codes einspielen.
-- Rückweg: 20261218_proj161_duell_einsatz_down.sql
--
-- 1. duels: Einsatz, wer eingezahlt hat, ob abgerechnet; neues Ende „declined“
-- 2. duel_coin_ledger: jede Münzbewegung eines Duells (nur Server)
-- 3. duel_stake_pay:  Einsatz einzahlen (Herausforderer beim Anlegen,
--                     Gegner beim Annehmen – bei Link/offener Herausforderung
--                     zugleich als Gegner eintragen). Alles in einem Schritt.
-- 4. duel_settle:     wie PROJ-159 plus „declined“ und Auszahlung der Einsätze
--                     (unabhängig von der Tagesgrenze)
-- 5. Löschen eines Duells mit offenem Einsatz erstattet (Konto gelöscht,
--    Herausforderer nie fertig geworden)

-- ─── 1. duels ───────────────────────────────────────────────────────────────
ALTER TABLE public.duels ADD COLUMN IF NOT EXISTS stake integer NOT NULL DEFAULT 0;
ALTER TABLE public.duels ADD COLUMN IF NOT EXISTS challenger_paid boolean NOT NULL DEFAULT false;
ALTER TABLE public.duels ADD COLUMN IF NOT EXISTS opponent_paid boolean NOT NULL DEFAULT false;
-- true, sobald alle Einsätze ausgezahlt oder erstattet sind
ALTER TABLE public.duels ADD COLUMN IF NOT EXISTS stake_settled boolean NOT NULL DEFAULT false;

ALTER TABLE public.duels DROP CONSTRAINT IF EXISTS duels_stake_check;
ALTER TABLE public.duels ADD CONSTRAINT duels_stake_check CHECK (stake IN (0, 10, 25, 50));

ALTER TABLE public.duels DROP CONSTRAINT IF EXISTS duels_end_kind_check;
ALTER TABLE public.duels ADD CONSTRAINT duels_end_kind_check
  CHECK (end_kind IN ('played', 'walkover', 'unclaimed', 'declined'));

ALTER TABLE public.duel_plays DROP CONSTRAINT IF EXISTS duel_plays_outcome_check;
ALTER TABLE public.duel_plays ADD CONSTRAINT duel_plays_outcome_check
  CHECK (outcome IN ('win', 'draw', 'loss', 'walkover', 'unclaimed', 'declined'));

-- Festgehaltene Münzen je Person zählen
CREATE INDEX IF NOT EXISTS idx_duels_stake_held_challenger
  ON public.duels (challenger_id) WHERE stake > 0 AND challenger_paid AND NOT stake_settled;
CREATE INDEX IF NOT EXISTS idx_duels_stake_held_opponent
  ON public.duels (opponent_id) WHERE stake > 0 AND opponent_paid AND NOT stake_settled;

-- ─── 2. duel_coin_ledger ────────────────────────────────────────────────────
-- Bewusst ohne Fremdschlüssel: Das Protokoll bleibt, auch wenn Duell oder
-- Konto gelöscht werden.
CREATE TABLE IF NOT EXISTS public.duel_coin_ledger (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  duel_id    uuid NOT NULL,
  user_id    uuid NOT NULL,
  -- stake = eingezahlt (negativ) · payout = gewonnen · refund = erstattet
  kind       text NOT NULL CHECK (kind IN ('stake', 'payout', 'refund')),
  amount     integer NOT NULL,
  -- warum (z. B. played, walkover, declined, opponent_deleted, discarded)
  reason     text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT duel_coin_ledger_sign CHECK ((kind = 'stake' AND amount < 0) OR (kind <> 'stake' AND amount > 0))
);

ALTER TABLE public.duel_coin_ledger ENABLE ROW LEVEL SECURITY;
-- Keine Richtlinie: nur der Server liest es.
REVOKE ALL ON public.duel_coin_ledger FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS idx_duel_coin_ledger_duel ON public.duel_coin_ledger (duel_id);
CREATE INDEX IF NOT EXISTS idx_duel_coin_ledger_user ON public.duel_coin_ledger (user_id, created_at DESC);

-- ─── Hilfe: Einsätze eines Duells auszahlen oder erstatten ─────────────────
-- Sieger vorhanden → er bekommt alles Eingezahlte; sonst bekommt jeder seins
-- zurück. Läuft nur einmal (stake_settled). Nur intern.
CREATE OR REPLACE FUNCTION public.duel_stake_resolve(p_duel_id uuid, p_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  d     public.duels%ROWTYPE;
  v_pot integer;
BEGIN
  SELECT * INTO d FROM public.duels WHERE id = p_duel_id FOR UPDATE;
  IF NOT FOUND OR d.stake = 0 OR d.stake_settled THEN RETURN; END IF;

  v_pot := d.stake * ((d.challenger_paid)::int + (d.opponent_paid)::int);
  IF v_pot > 0 THEN
    IF d.winner_id IS NOT NULL AND (d.winner_id = d.challenger_id OR d.winner_id = d.opponent_id) THEN
      UPDATE public.profiles SET coin_balance = coin_balance + v_pot WHERE id = d.winner_id;
      INSERT INTO public.duel_coin_ledger (duel_id, user_id, kind, amount, reason)
      VALUES (d.id, d.winner_id, 'payout', v_pot, p_reason);
    ELSE
      IF d.challenger_paid THEN
        UPDATE public.profiles SET coin_balance = coin_balance + d.stake WHERE id = d.challenger_id;
        INSERT INTO public.duel_coin_ledger (duel_id, user_id, kind, amount, reason)
        VALUES (d.id, d.challenger_id, 'refund', d.stake, p_reason);
      END IF;
      IF d.opponent_paid AND d.opponent_id IS NOT NULL THEN
        UPDATE public.profiles SET coin_balance = coin_balance + d.stake WHERE id = d.opponent_id;
        INSERT INTO public.duel_coin_ledger (duel_id, user_id, kind, amount, reason)
        VALUES (d.id, d.opponent_id, 'refund', d.stake, p_reason);
      END IF;
    END IF;
  END IF;

  UPDATE public.duels SET stake_settled = true WHERE id = d.id;
END
$function$;

REVOKE ALL ON FUNCTION public.duel_stake_resolve(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.duel_stake_resolve(uuid, text) TO service_role;

-- ─── 3. duel_stake_pay ──────────────────────────────────────────────────────
-- Einsatz für p_user_id einzahlen. Prüft in EINEM Schritt: Münzstand, höchstens
-- p_hold_max festgehalten, höchstens p_pair_per_day Einsatz-Duelle je Paar und
-- Tag. Hat das Duell noch keinen Gegner (Link, offene Herausforderung), wird
-- p_user_id zugleich als Gegner eingetragen.
-- Rückgabe: paid | already | too_poor | hold_limit | pair_limit | taken |
--           expired | pair_conflict | not_allowed | missing
CREATE OR REPLACE FUNCTION public.duel_stake_pay(
  p_duel_id      uuid,
  p_user_id      uuid,
  p_hold_max     integer,
  p_pair_per_day integer,
  p_only_open    boolean DEFAULT false
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  d        public.duels%ROWTYPE;
  v_role   text;
  v_other  uuid;
  v_held   integer;
  v_pair   integer;
  v_today  date := (now() AT TIME ZONE 'Europe/Berlin')::date;
BEGIN
  SELECT * INTO d FROM public.duels WHERE id = p_duel_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  IF d.stake = 0 THEN RETURN 'not_allowed'; END IF;

  IF d.challenger_id = p_user_id THEN
    v_role := 'challenger';
    IF d.challenger_paid THEN RETURN 'already'; END IF;
    IF d.status <> 'preparing' THEN RETURN 'not_allowed'; END IF;
    v_other := d.opponent_id;
  ELSIF d.opponent_id = p_user_id THEN
    v_role := 'opponent';
    IF d.opponent_paid THEN RETURN 'already'; END IF;
    IF d.status <> 'open' OR d.deadline_at IS NULL OR d.deadline_at <= now() THEN RETURN 'expired'; END IF;
    v_other := d.challenger_id;
  ELSIF d.opponent_id IS NULL THEN
    -- Link oder offene Herausforderung: annehmen und einzahlen zugleich
    v_role := 'opponent';
    IF p_only_open AND d.match_kind <> 'open' THEN RETURN 'missing'; END IF;
    IF d.status <> 'open' OR d.deadline_at IS NULL OR d.deadline_at <= now() THEN RETURN 'expired'; END IF;
    v_other := d.challenger_id;
  ELSE
    RETURN 'taken';
  END IF;

  -- Je Person nacheinander, damit zwei gleichzeitige Einzahlungen die Grenzen nicht überlisten
  PERFORM pg_advisory_xact_lock(hashtext('duel_stake:' || p_user_id::text));

  SELECT coalesce(sum(stake), 0) INTO v_held FROM public.duels
   WHERE stake > 0 AND NOT stake_settled
     AND ((challenger_id = p_user_id AND challenger_paid) OR (opponent_id = p_user_id AND opponent_paid));
  IF v_held + d.stake > p_hold_max THEN RETURN 'hold_limit'; END IF;

  IF v_other IS NOT NULL THEN
    SELECT count(*) INTO v_pair FROM public.duels x
     WHERE x.id <> d.id AND x.stake > 0 AND x.challenger_paid
       AND (x.created_at AT TIME ZONE 'Europe/Berlin')::date = v_today
       AND coalesce(x.end_kind, '') NOT IN ('declined', 'unclaimed')
       AND ((x.challenger_id = p_user_id AND x.opponent_id = v_other)
         OR (x.challenger_id = v_other AND x.opponent_id = p_user_id));
    IF v_pair >= p_pair_per_day THEN RETURN 'pair_limit'; END IF;
  END IF;

  -- Abziehen nur, wenn genug da ist (wie der Shop): nie negativ
  UPDATE public.profiles SET coin_balance = coin_balance - d.stake
   WHERE id = p_user_id AND coin_balance >= d.stake;
  IF NOT FOUND THEN RETURN 'too_poor'; END IF;

  IF v_role = 'challenger' THEN
    UPDATE public.duels SET challenger_paid = true WHERE id = d.id;
  ELSIF d.opponent_id IS NULL THEN
    -- Läuft zwischen beiden schon ein Duell, schlägt das fehl (unique_violation,
    -- unten): dann wird auch der Abzug zurückgenommen
    UPDATE public.duels SET opponent_id = p_user_id, accepted_at = now(), opponent_paid = true WHERE id = d.id;
    INSERT INTO public.duel_plays (duel_id, user_id, role) VALUES (d.id, p_user_id, 'opponent')
    ON CONFLICT (duel_id, user_id) DO NOTHING;
  ELSE
    UPDATE public.duels SET opponent_paid = true, accepted_at = coalesce(accepted_at, now()) WHERE id = d.id;
  END IF;

  INSERT INTO public.duel_coin_ledger (duel_id, user_id, kind, amount, reason)
  VALUES (d.id, p_user_id, 'stake', -d.stake, v_role);
  RETURN 'paid';
EXCEPTION
  WHEN unique_violation THEN RETURN 'pair_conflict';
END
$function$;

REVOKE ALL ON FUNCTION public.duel_stake_pay(uuid, uuid, integer, integer, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.duel_stake_pay(uuid, uuid, integer, integer, boolean) TO service_role;

-- ─── 4. duel_settle (ersetzt PROJ-159) ──────────────────────────────────────
-- Neu: p_end_kind „declined“ (Gegner hat ein Duell mit Einsatz abgelehnt, bevor
-- er eingezahlt hat): kein Sieger, Herausforderer bekommt die normale Belohnung
-- für seine Antworten. Danach werden die Einsätze ausgezahlt oder erstattet –
-- unabhängig von der Tagesgrenze (Münzen werden nur umverteilt).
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
  IF p_end_kind NOT IN ('played', 'walkover', 'unclaimed', 'declined') THEN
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
  ELSIF p_end_kind = 'declined' THEN
    IF d.opponent_id IS NULL OR d.stake = 0 OR d.opponent_paid THEN
      RAISE EXCEPTION 'CANNOT_DECLINE' USING ERRCODE = '55000';
    END IF;
    v_winner := NULL;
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
      WHEN p_end_kind = 'declined'  THEN 'declined'
      WHEN p_end_kind = 'walkover'  THEN 'walkover'
      WHEN v_winner IS NULL         THEN 'draw'
      WHEN v_winner = p.user_id     THEN 'win'
      ELSE 'loss' END;

    SELECT count(*) FILTER (WHERE coalesce((a->>'correct')::boolean, false)), count(*)
      INTO v_correct, v_total
      FROM jsonb_array_elements(p.answers) a;
    v_total := greatest(v_total, jsonb_array_length(d.questions));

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
      UPDATE public.profiles
         SET total_xp = total_xp + v_xp, coin_balance = coin_balance + v_coins
       WHERE id = p.user_id;
    ELSE
      v_xp := 0; v_coins := 0; v_status := 'limited';
    END IF;

    INSERT INTO public.quiz_sessions (user_id, subject_id, score, total, xp_earned, coins_earned)
    VALUES (p.user_id, d.subject_id, v_correct, v_total, v_xp, v_coins)
    RETURNING id INTO v_session;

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

  -- Einsätze: Sieger nimmt alles, sonst zurück (nicht von der Tagesgrenze betroffen)
  PERFORM public.duel_stake_resolve(d.id, p_end_kind);

  RETURN 'settled';
END
$function$;

REVOKE ALL ON FUNCTION public.duel_settle(uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.duel_settle(uuid, text, jsonb) TO service_role;

-- ─── 5. Erstattung beim Löschen ─────────────────────────────────────────────
-- Ein Duell verschwindet, ohne abgerechnet zu sein: Konto gelöscht (Kaskade
-- über auth.users) oder Herausforderer nie fertig geworden (Server löscht).
--   Gegner gelöscht        → Herausforderer bekommt alles Eingezahlte
--   Herausforderer gelöscht → Gegner bekommt seinen Einsatz zurück
--   sonst                  → jeder bekommt seins zurück
-- Bei der Kaskade ist die Zeile in auth.users in diesem Moment schon weg.
CREATE OR REPLACE FUNCTION public.duel_stake_refund_on_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_c_gone boolean;
  v_o_gone boolean;
  v_pot    integer;
BEGIN
  IF OLD.stake = 0 OR OLD.stake_settled OR NOT (OLD.challenger_paid OR OLD.opponent_paid) THEN
    RETURN OLD;
  END IF;

  v_c_gone := NOT EXISTS (SELECT 1 FROM auth.users WHERE id = OLD.challenger_id);
  v_o_gone := OLD.opponent_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id = OLD.opponent_id);
  v_pot := OLD.stake * ((OLD.challenger_paid)::int + (OLD.opponent_paid)::int);

  IF v_o_gone AND NOT v_c_gone THEN
    UPDATE public.profiles SET coin_balance = coin_balance + v_pot WHERE id = OLD.challenger_id;
    INSERT INTO public.duel_coin_ledger (duel_id, user_id, kind, amount, reason)
    VALUES (OLD.id, OLD.challenger_id, 'refund', v_pot, 'opponent_deleted');
  ELSIF v_c_gone AND NOT v_o_gone THEN
    IF OLD.opponent_paid THEN
      UPDATE public.profiles SET coin_balance = coin_balance + OLD.stake WHERE id = OLD.opponent_id;
      INSERT INTO public.duel_coin_ledger (duel_id, user_id, kind, amount, reason)
      VALUES (OLD.id, OLD.opponent_id, 'refund', OLD.stake, 'challenger_deleted');
    END IF;
  ELSIF NOT v_c_gone AND NOT v_o_gone THEN
    IF OLD.challenger_paid THEN
      UPDATE public.profiles SET coin_balance = coin_balance + OLD.stake WHERE id = OLD.challenger_id;
      INSERT INTO public.duel_coin_ledger (duel_id, user_id, kind, amount, reason)
      VALUES (OLD.id, OLD.challenger_id, 'refund', OLD.stake, 'discarded');
    END IF;
    IF OLD.opponent_paid AND OLD.opponent_id IS NOT NULL THEN
      UPDATE public.profiles SET coin_balance = coin_balance + OLD.stake WHERE id = OLD.opponent_id;
      INSERT INTO public.duel_coin_ledger (duel_id, user_id, kind, amount, reason)
      VALUES (OLD.id, OLD.opponent_id, 'refund', OLD.stake, 'discarded');
    END IF;
  END IF;
  RETURN OLD;
END
$function$;

REVOKE ALL ON FUNCTION public.duel_stake_refund_on_delete() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_duels_stake_refund ON public.duels;
CREATE TRIGGER trg_duels_stake_refund
  BEFORE DELETE ON public.duels
  FOR EACH ROW EXECUTE FUNCTION public.duel_stake_refund_on_delete();
