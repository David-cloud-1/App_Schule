-- PROJ-161, Schritt 2: Duell – Einsatz (Frachtmünzen setzen, Sieger nimmt alles).
--
-- Voraussetzung: 20261217_proj161_muenzbuchung.sql (Schritt 1) ist eingespielt.
-- Rein ergänzend: Der Code von PROJ-159/160 läuft mit dieser Migration unverändert
-- weiter (Einsatz 0 = alles wie bisher). Rückweg: 20261218_proj161_duell_einsatz_down.sql
--
-- 1. duels.stake, Ende „declined“ (abgelehnt)
-- 2. duel_plays: eingezahlt wann, Ausgang des Einsatzes, ausgezahlter Betrag
-- 3. coin_ledger – Münzprotokoll (wer, wann, welches Duell, Betrag, Art). Bleibt
--    erhalten, wenn Duell oder Gegner gelöscht werden. Nur der Server liest es.
-- 4. duel_stake_credit / duel_stake_held – interne Helfer
-- 5. duel_stake_pay   – Einsatz abziehen (Herausforderer beim Start, Gegner beim
--                       Annehmen; Link/offene Herausforderung: annehmen im selben Schritt)
-- 6. duel_settle      – wie bisher + Ende „declined“ + Auszahlung/Erstattung des Einsatzes
-- 7. duel_decline     – Gegner lehnt ab (nur mit Einsatz, nur vor dem Einzahlen)
-- 8. Trigger vor dem Löschen eines laufenden Duells: Einsätze erstatten
--
-- Quelle der Wahrheit für festgehaltene Münzen ist das Protokoll, nicht duel_plays:
-- beim Löschen eines Kontos verschwinden dessen duel_plays-Zeilen möglicherweise
-- vor dem Duell (Reihenfolge der Cascades ist nicht garantiert).

-- ─── 1. duels ───────────────────────────────────────────────────────────────
ALTER TABLE public.duels
  ADD COLUMN IF NOT EXISTS stake integer NOT NULL DEFAULT 0;
ALTER TABLE public.duels DROP CONSTRAINT IF EXISTS duels_stake_check;
ALTER TABLE public.duels
  ADD CONSTRAINT duels_stake_check CHECK (stake IN (0, 10, 25, 50));

-- declined = Gegner hat ein Duell mit Einsatz abgelehnt
ALTER TABLE public.duels DROP CONSTRAINT IF EXISTS duels_end_kind_check;
ALTER TABLE public.duels
  ADD CONSTRAINT duels_end_kind_check CHECK (end_kind IN ('played', 'walkover', 'unclaimed', 'declined'));

-- Einsatz-Duelle eines Paares am Tag zählen
CREATE INDEX IF NOT EXISTS idx_duels_stake_pair
  ON public.duels (challenger_id, opponent_id, created_at)
  WHERE stake > 0;

-- ─── 2. duel_plays ──────────────────────────────────────────────────────────
ALTER TABLE public.duel_plays
  ADD COLUMN IF NOT EXISTS stake_paid_at timestamptz,
  -- won = beide Einsätze bekommen · lost = Einsatz verloren · refunded = zurück
  ADD COLUMN IF NOT EXISTS stake_result  text,
  -- bei der Abrechnung gutgeschrieben (Sieg: beide Einsätze, Erstattung: der eigene)
  ADD COLUMN IF NOT EXISTS stake_payout  integer NOT NULL DEFAULT 0;

ALTER TABLE public.duel_plays DROP CONSTRAINT IF EXISTS duel_plays_stake_result_check;
ALTER TABLE public.duel_plays
  ADD CONSTRAINT duel_plays_stake_result_check CHECK (stake_result IN ('won', 'lost', 'refunded'));
ALTER TABLE public.duel_plays DROP CONSTRAINT IF EXISTS duel_plays_stake_payout_check;
ALTER TABLE public.duel_plays
  ADD CONSTRAINT duel_plays_stake_payout_check CHECK (stake_payout >= 0);

ALTER TABLE public.duel_plays DROP CONSTRAINT IF EXISTS duel_plays_outcome_check;
ALTER TABLE public.duel_plays
  ADD CONSTRAINT duel_plays_outcome_check CHECK (outcome IN ('win', 'draw', 'loss', 'walkover', 'unclaimed', 'declined'));

-- ─── 3. coin_ledger ─────────────────────────────────────────────────────────
-- user_id: wird beim Löschen des Kontos geleert (kein Personenbezug bleibt), die
-- Zeile selbst bleibt, damit die Summe je Duell stimmt. duel_id bewusst ohne
-- Fremdschlüssel: das Protokoll überlebt das Duell.
CREATE TABLE IF NOT EXISTS public.coin_ledger (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  duel_id     uuid,
  amount      integer NOT NULL CHECK (amount <> 0),
  -- stake_paid (negativ) · stake_won · stake_refunded (positiv)
  kind        text NOT NULL CHECK (kind IN ('stake_paid', 'stake_won', 'stake_refunded')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT coin_ledger_sign CHECK ((kind = 'stake_paid') = (amount < 0))
);

ALTER TABLE public.coin_ledger ENABLE ROW LEVEL SECURITY;
-- Bewusst keine Richtlinie: nur der Server (Service-Schlüssel) liest es.
REVOKE ALL ON public.coin_ledger FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS idx_coin_ledger_user ON public.coin_ledger (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_coin_ledger_duel ON public.coin_ledger (duel_id);

COMMENT ON TABLE public.coin_ledger IS
  'PROJ-161: Münzbewegungen der Duell-Einsätze. Nur über duel_stake_pay, duel_settle, duel_decline und den Lösch-Trigger an duels.';

-- ─── 4. interne Helfer ──────────────────────────────────────────────────────
-- Gutschrift + Protokoll in einem Schritt (addieren, nie Lesen-dann-Schreiben)
CREATE OR REPLACE FUNCTION public.duel_stake_credit(p_duel_id uuid, p_user_id uuid, p_amount integer, p_kind text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF p_amount <= 0 OR p_user_id IS NULL THEN RETURN; END IF;
  UPDATE public.profiles SET coin_balance = coin_balance + p_amount WHERE id = p_user_id;
  INSERT INTO public.coin_ledger (user_id, duel_id, amount, kind) VALUES (p_user_id, p_duel_id, p_amount, p_kind);
END
$function$;

-- Was ist in einem (noch nicht abgerechneten) Duell je Person eingezahlt?
-- user_id ist leer, wenn das Konto schon gelöscht ist.
CREATE OR REPLACE FUNCTION public.duel_stake_held(p_duel_id uuid)
RETURNS TABLE (user_id uuid, held integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT l.user_id, (-sum(l.amount))::integer
    FROM public.coin_ledger l
   WHERE l.duel_id = p_duel_id AND l.kind = 'stake_paid'
   GROUP BY l.user_id;
$function$;

REVOKE ALL ON FUNCTION public.duel_stake_credit(uuid, uuid, integer, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.duel_stake_held(uuid) FROM PUBLIC, anon, authenticated, service_role;

-- ─── 5. duel_stake_pay ──────────────────────────────────────────────────────
-- Zieht den Einsatz ab und hält ihn fest. Prüft in EINEM Schritt:
--   Münzstand (nie negativ), höchstens p_max_held festgehalten über alle offenen
--   Duelle, höchstens p_pair_per_day Einsatz-Duelle je Paar und Berliner Tag.
-- Herausforderer: solange er seine Runde spielt (status preparing).
-- Gegner: solange die Frist läuft. Ist noch kein Gegner eingetragen (Link oder
--   offene Herausforderung), nimmt er das Duell im selben Schritt an.
-- Rückgabe: { result, coin_balance }
--   result: paid | already | missing | no_stake | not_allowed | expired |
--           taken | pair_conflict | held_limit | pair_limit | not_enough_coins
CREATE OR REPLACE FUNCTION public.duel_stake_pay(
  p_duel_id      uuid,
  p_user_id      uuid,
  p_max_held     integer,
  p_pair_per_day integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  d        public.duels%ROWTYPE;
  v_today  date := (now() AT TIME ZONE 'Europe/Berlin')::date;
  v_claim  boolean := false;
  v_other  uuid;
  v_held   integer;
  v_pair   integer;
  v_bal    integer;
BEGIN
  SELECT * INTO d FROM public.duels WHERE id = p_duel_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('result', 'missing'); END IF;
  IF d.stake <= 0 THEN RETURN jsonb_build_object('result', 'no_stake'); END IF;

  IF EXISTS (SELECT 1 FROM public.coin_ledger
              WHERE duel_id = d.id AND user_id = p_user_id AND kind = 'stake_paid') THEN
    SELECT coin_balance INTO v_bal FROM public.profiles WHERE id = p_user_id;
    RETURN jsonb_build_object('result', 'already', 'coin_balance', v_bal);
  END IF;

  IF p_user_id = d.challenger_id THEN
    IF d.status <> 'preparing' THEN RETURN jsonb_build_object('result', 'not_allowed'); END IF;
    v_other := d.opponent_id;
  ELSE
    IF d.status <> 'open' OR d.deadline_at IS NULL OR d.deadline_at <= now() THEN
      RETURN jsonb_build_object('result', 'expired');
    END IF;
    IF d.opponent_id IS NULL THEN
      IF d.match_kind NOT IN ('link', 'open') THEN RETURN jsonb_build_object('result', 'not_allowed'); END IF;
      v_claim := true;
    ELSIF d.opponent_id <> p_user_id THEN
      RETURN jsonb_build_object('result', CASE WHEN d.match_kind IN ('link', 'open') THEN 'taken' ELSE 'not_allowed' END);
    END IF;
    v_other := d.challenger_id;
  END IF;

  IF NOT v_claim AND NOT EXISTS (SELECT 1 FROM public.duel_plays WHERE duel_id = d.id AND user_id = p_user_id) THEN
    RETURN jsonb_build_object('result', 'not_allowed');
  END IF;

  -- Grenzen je Person und je Paar nacheinander prüfen (immer erst Person, dann Paar)
  PERFORM pg_advisory_xact_lock(hashtext('duel_stake:' || p_user_id::text));
  IF v_other IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('duel_stake_pair:' || least(p_user_id, v_other)::text || ':' || greatest(p_user_id, v_other)::text));
  END IF;

  SELECT coalesce(sum(-l.amount), 0)::integer INTO v_held
    FROM public.coin_ledger l
    JOIN public.duels y ON y.id = l.duel_id
   WHERE l.user_id = p_user_id AND l.kind = 'stake_paid' AND y.status <> 'finished';
  IF v_held + d.stake > p_max_held THEN RETURN jsonb_build_object('result', 'held_limit'); END IF;

  IF v_other IS NOT NULL THEN
    SELECT count(*) INTO v_pair
      FROM public.duels y
     WHERE y.id <> d.id AND y.stake > 0
       AND ((y.challenger_id = p_user_id AND y.opponent_id = v_other)
         OR (y.challenger_id = v_other AND y.opponent_id = p_user_id))
       AND (y.created_at AT TIME ZONE 'Europe/Berlin')::date = v_today
       AND coalesce(y.end_kind, '') NOT IN ('declined', 'unclaimed');
    IF v_pair >= p_pair_per_day THEN RETURN jsonb_build_object('result', 'pair_limit'); END IF;
  END IF;

  BEGIN
    -- Abziehen nur, wenn genug da ist (wie der Shop): nie negativ, auch bei
    -- gleichzeitigem Kauf
    UPDATE public.profiles
       SET coin_balance = coin_balance - d.stake
     WHERE id = p_user_id AND coin_balance >= d.stake
    RETURNING coin_balance INTO v_bal;
    IF NOT FOUND THEN RETURN jsonb_build_object('result', 'not_enough_coins'); END IF;

    IF v_claim THEN
      UPDATE public.duels SET opponent_id = p_user_id, accepted_at = now() WHERE id = d.id;
      INSERT INTO public.duel_plays (duel_id, user_id, role) VALUES (d.id, p_user_id, 'opponent')
        ON CONFLICT (duel_id, user_id) DO NOTHING;
    END IF;

    UPDATE public.duel_plays SET stake_paid_at = now() WHERE duel_id = d.id AND user_id = p_user_id;
    INSERT INTO public.coin_ledger (user_id, duel_id, amount, kind) VALUES (p_user_id, d.id, -d.stake, 'stake_paid');
  EXCEPTION WHEN unique_violation THEN
    -- Es läuft schon ein Duell dieses Herausforderers gegen mich: alles in diesem
    -- Block (auch der Abzug) ist zurückgenommen
    RETURN jsonb_build_object('result', 'pair_conflict');
  END;

  RETURN jsonb_build_object('result', 'paid', 'coin_balance', v_bal);
END
$function$;

REVOKE ALL ON FUNCTION public.duel_stake_pay(uuid, uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.duel_stake_pay(uuid, uuid, integer, integer) TO service_role;

-- ─── 6. duel_settle ─────────────────────────────────────────────────────────
-- Wie in PROJ-159, dazu:
--   * Ende „declined“: kein Sieger, der Herausforderer bekommt die normale
--     Runden-Belohnung für seine Antworten (Ausgang „declined“, ohne Zusatz).
--   * Einsatz (ausgenommen von den Tagesgrenzen – Münzen werden nur umverteilt):
--       Sieger (gespielt oder kampflos) bekommt alles Eingezahlte,
--       Unentschieden / niemand angenommen / abgelehnt: jeder bekommt seins zurück.
--     Hat der Sieger selbst nichts eingezahlt (darf nicht vorkommen), wird erstattet.
CREATE OR REPLACE FUNCTION public.duel_settle(p_duel_id uuid, p_end_kind text, p_rules jsonb)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  d          public.duels%ROWTYPE;
  p          public.duel_plays%ROWTYPE;
  h          record;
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
  v_pot      integer;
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
  ELSIF p_end_kind = 'unclaimed' THEN
    IF d.opponent_id IS NOT NULL THEN RAISE EXCEPTION 'HAS_OPPONENT' USING ERRCODE = '55000'; END IF;
    v_winner := NULL;
  ELSE
    v_winner := NULL;  -- declined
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

  -- ── Einsatz auszahlen oder erstatten (PROJ-161) ──
  IF d.stake > 0 THEN
    SELECT coalesce(sum(x.held), 0)::integer INTO v_pot FROM public.duel_stake_held(d.id) x;
    IF v_pot > 0 THEN
      IF v_winner IS NOT NULL
         AND EXISTS (SELECT 1 FROM public.duel_stake_held(d.id) x WHERE x.user_id = v_winner) THEN
        PERFORM public.duel_stake_credit(d.id, v_winner, v_pot, 'stake_won');
        UPDATE public.duel_plays
           SET stake_result = CASE WHEN user_id = v_winner THEN 'won' ELSE 'lost' END,
               stake_payout = CASE WHEN user_id = v_winner THEN v_pot ELSE 0 END
         WHERE duel_id = d.id AND stake_paid_at IS NOT NULL;
      ELSE
        FOR h IN SELECT * FROM public.duel_stake_held(d.id) LOOP
          PERFORM public.duel_stake_credit(d.id, h.user_id, h.held, 'stake_refunded');
          UPDATE public.duel_plays SET stake_result = 'refunded', stake_payout = h.held
           WHERE duel_id = d.id AND user_id = h.user_id;
        END LOOP;
      END IF;
    END IF;
  END IF;

  RETURN 'settled';
END
$function$;

REVOKE ALL ON FUNCTION public.duel_settle(uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.duel_settle(uuid, text, jsonb) TO service_role;

-- ─── 7. duel_decline ────────────────────────────────────────────────────────
-- Der Gegner lehnt ein Duell MIT Einsatz ab, solange er nicht eingezahlt und
-- nicht begonnen hat und die Frist läuft. Rechnet sofort ab (Ende „declined“).
-- Bei einem Einladungslink ohne Gegner wird die ablehnende Person als Gegner
-- eingetragen (damit der Herausforderer sieht, wer abgelehnt hat). Offene
-- Herausforderungen lehnt man nicht ab – man nimmt sie einfach nicht an.
-- Rückgabe: declined | already | missing | no_stake | not_allowed | expired |
--           already_paid | pair_conflict
CREATE OR REPLACE FUNCTION public.duel_decline(p_duel_id uuid, p_user_id uuid, p_rules jsonb)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  d public.duels%ROWTYPE;
BEGIN
  SELECT * INTO d FROM public.duels WHERE id = p_duel_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  IF d.stake <= 0 THEN RETURN 'no_stake'; END IF;
  IF d.status = 'finished' THEN
    RETURN CASE WHEN d.end_kind = 'declined' AND d.opponent_id = p_user_id THEN 'already' ELSE 'expired' END;
  END IF;
  IF p_user_id = d.challenger_id OR d.status <> 'open' THEN RETURN 'not_allowed'; END IF;
  IF d.deadline_at IS NULL OR d.deadline_at <= now() THEN RETURN 'expired'; END IF;

  IF d.opponent_id IS NULL THEN
    IF d.match_kind <> 'link' THEN RETURN 'not_allowed'; END IF;
    BEGIN
      UPDATE public.duels SET opponent_id = p_user_id WHERE id = d.id;
    EXCEPTION WHEN unique_violation THEN
      RETURN 'pair_conflict';
    END;
  ELSIF d.opponent_id <> p_user_id THEN
    RETURN 'not_allowed';
  ELSIF EXISTS (SELECT 1 FROM public.coin_ledger
                 WHERE duel_id = d.id AND user_id = p_user_id AND kind = 'stake_paid')
     OR EXISTS (SELECT 1 FROM public.duel_plays
                 WHERE duel_id = d.id AND user_id = p_user_id AND started_at IS NOT NULL) THEN
    RETURN 'already_paid';
  END IF;

  PERFORM public.duel_settle(d.id, 'declined', p_rules);
  UPDATE public.duel_plays SET outcome = 'declined' WHERE duel_id = d.id AND user_id = p_user_id;
  RETURN 'declined';
END
$function$;

REVOKE ALL ON FUNCTION public.duel_decline(uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.duel_decline(uuid, uuid, jsonb) TO service_role;

-- ─── 8. Erstatten beim Löschen eines laufenden Duells ───────────────────────
-- Fälle: Herausforderer wurde nie fertig (Duell wird verworfen), Konto gelöscht.
--   beide da                → jeder bekommt seins zurück
--   Gegner gelöscht         → Herausforderer bekommt alles Eingezahlte
--   Herausforderer gelöscht → Gegner bekommt seinen Einsatz zurück
-- Ob ein Konto gelöscht ist, entscheidet auth.users (beim Cascade ist die Zeile
-- schon weg). Eigene Funktion, damit die Probe die Fälle ohne echtes Löschen prüft.
CREATE OR REPLACE FUNCTION public.duel_stake_release(p_duel_id uuid, p_challenger_id uuid, p_challenger_gone boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  h      record;
  v_gone boolean;
BEGIN
  FOR h IN SELECT * FROM public.duel_stake_held(p_duel_id) LOOP
    v_gone := h.user_id IS NULL
           OR (h.user_id = p_challenger_id AND p_challenger_gone)
           OR NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = h.user_id);
    IF NOT v_gone THEN
      PERFORM public.duel_stake_credit(p_duel_id, h.user_id, h.held, 'stake_refunded');
    ELSIF NOT p_challenger_gone AND h.user_id IS DISTINCT FROM p_challenger_id THEN
      -- Einsatz des gelöschten Gegners geht an den Herausforderer
      PERFORM public.duel_stake_credit(p_duel_id, p_challenger_id, h.held, 'stake_won');
    END IF;
    -- sonst: Einsatz des gelöschten Herausforderers verfällt mit seinem Konto
  END LOOP;
END
$function$;

REVOKE ALL ON FUNCTION public.duel_stake_release(uuid, uuid, boolean) FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.duels_release_stake_on_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  PERFORM public.duel_stake_release(
    OLD.id,
    OLD.challenger_id,
    NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = OLD.challenger_id)
  );
  RETURN OLD;
END
$function$;

REVOKE ALL ON FUNCTION public.duels_release_stake_on_delete() FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS duels_release_stake ON public.duels;
CREATE TRIGGER duels_release_stake
  BEFORE DELETE ON public.duels
  FOR EACH ROW
  WHEN (OLD.status <> 'finished' AND OLD.stake > 0)
  EXECUTE FUNCTION public.duels_release_stake_on_delete();
