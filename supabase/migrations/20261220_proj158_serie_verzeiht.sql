-- PROJ-158: Die Serie verzeiht – Freeze, Frühbonus, Badge „Zweiter Tag“
--
-- VOR dem Ausliefern des Codes einspielen. Der alte Code läuft danach weiter
-- (book_round_reward bleibt unverändert, neue Spalten haben Vorgaben).
--
-- Die Regel selbst (Serie, Gutschrift, Verbrauch) rechnet der Server in
-- src/lib/streak-rules.ts. Die Datenbank speichert nur, wenn sich der Stand
-- seit dem Lesen nicht geändert hat (apply_learning_day). Einzige Ausnahme:
-- der Kauf (buy_streak_freeze) holt die Gratis-Woche selbst nach – gleiche
-- Regel wie applyWeeklyCredit().

-- ── 1. Vorrat je Konto ───────────────────────────────────────────────────────

ALTER TABLE public.profiles
  ADD COLUMN streak_freezes smallint NOT NULL DEFAULT 1
    CONSTRAINT profiles_streak_freezes_range CHECK (streak_freezes BETWEEN 0 AND 2),
  -- Montag der zuletzt abgerechneten Gratis-Woche (Berlin). Vorgabe = laufende
  -- Woche: neue und bestehende Konten starten mit genau 1 Freeze.
  ADD COLUMN freeze_credit_week date
    DEFAULT (date_trunc('week', (now() AT TIME ZONE 'Europe/Berlin'))::date),
  -- Wie viele Freezes zuletzt eine Serie gerettet haben, Hinweis noch nicht gezeigt
  ADD COLUMN freeze_rescue_notice smallint NOT NULL DEFAULT 0
    CONSTRAINT profiles_freeze_rescue_notice_range CHECK (freeze_rescue_notice >= 0);

-- Bestehende Zeilen haben durch ADD COLUMN … DEFAULT schon 1 Freeze und die
-- laufende Woche. Nutzer dürfen die Spalten nicht selbst schreiben: profiles
-- hat nur spaltenweise UPDATE-Rechte (20260924_lock_profile_columns.sql).

-- ── 2. Preis je Bereich (Währung heißt je Bereich anders) ────────────────────

ALTER TABLE public.departments
  ADD COLUMN freeze_price integer NOT NULL DEFAULT 30
    CONSTRAINT departments_freeze_price_positive CHECK (freeze_price > 0);

-- ── 3. Freeze-Buch ───────────────────────────────────────────────────────────

CREATE TABLE public.streak_freeze_ledger (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- An auth.users: Konto löschen (PROJ-60) nimmt die Zeilen mit
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  delta      smallint NOT NULL CHECK (delta <> 0 AND delta BETWEEN -2 AND 2),
  reason     text NOT NULL CHECK (reason IN ('weekly', 'purchase', 'rescue')),
  -- Berliner Tag der Buchung
  day        date NOT NULL,
  coins_paid integer CHECK (coins_paid IS NULL OR coins_paid > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_streak_freeze_ledger_user ON public.streak_freeze_ledger (user_id, created_at DESC);
CREATE INDEX idx_streak_freeze_ledger_reason_day ON public.streak_freeze_ledger (reason, day);

ALTER TABLE public.streak_freeze_ledger ENABLE ROW LEVEL SECURITY;

-- Lesen: nur die eigenen Zeilen. Schreiben: nur die Funktionen unten
-- (Service-Rolle bzw. SECURITY DEFINER) – deshalb keine INSERT/UPDATE/DELETE-Policy.
CREATE POLICY "streak_freeze_ledger_select_own" ON public.streak_freeze_ledger
  FOR SELECT TO authenticated USING (user_id = auth.uid());

REVOKE INSERT, UPDATE, DELETE ON public.streak_freeze_ledger FROM anon, authenticated;

-- ── 4. Lerntag speichern (nur Server) ────────────────────────────────────────
-- Vergleichen-und-Setzen: Hat sich Tag, Vorrat oder Gutschrift-Woche seit dem
-- Lesen geändert (zweite Runde, Kauf, Duell gleichzeitig), wird nichts
-- geschrieben und false geliefert. Der Server liest dann neu und rechnet nochmal.

CREATE OR REPLACE FUNCTION public.apply_learning_day(
  p_user_id         uuid,
  p_expect_last     date,
  p_expect_freezes  smallint,
  p_expect_week     date,
  p_day             date,
  p_streak          integer,
  p_longest         integer,
  p_freezes         smallint,
  p_week            date,
  p_credited        boolean,
  p_used            smallint
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  IF p_streak < 0 OR p_used < 0 OR p_used > 2 OR p_freezes NOT BETWEEN 0 AND 2 THEN
    RAISE EXCEPTION 'invalid_learning_day';
  END IF;

  UPDATE public.profiles
     SET current_streak       = p_streak,
         longest_streak       = greatest(coalesce(longest_streak, 0), p_longest),
         last_session_date    = p_day,
         streak_freezes       = p_freezes,
         freeze_credit_week   = p_week,
         freeze_rescue_notice = CASE WHEN p_used > 0 THEN p_used ELSE freeze_rescue_notice END
   WHERE id = p_user_id
     AND last_session_date  IS NOT DISTINCT FROM p_expect_last
     AND streak_freezes     =  p_expect_freezes
     AND freeze_credit_week IS NOT DISTINCT FROM p_expect_week;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF p_credited THEN
    INSERT INTO public.streak_freeze_ledger (user_id, delta, reason, day)
    VALUES (p_user_id, 1, 'weekly', p_day);
  END IF;
  IF p_used > 0 THEN
    INSERT INTO public.streak_freeze_ledger (user_id, delta, reason, day)
    VALUES (p_user_id, -p_used, 'rescue', p_day);
  END IF;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_learning_day(uuid, date, smallint, date, date, integer, integer, smallint, date, boolean, smallint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_learning_day(uuid, date, smallint, date, date, integer, integer, smallint, date, boolean, smallint)
  TO service_role;

-- ── 5. Rettungs-Hinweis einmal abholen (nur Server) ──────────────────────────

CREATE OR REPLACE FUNCTION public.take_freeze_notice(p_user_id uuid)
RETURNS integer
LANGUAGE sql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $$
  UPDATE public.profiles p
     SET freeze_rescue_notice = 0
    FROM (SELECT id, freeze_rescue_notice AS n
            FROM public.profiles
           WHERE id = p_user_id AND freeze_rescue_notice > 0
             FOR UPDATE) old
   WHERE p.id = old.id
  RETURNING old.n;
$$;

REVOKE ALL ON FUNCTION public.take_freeze_notice(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.take_freeze_notice(uuid) TO service_role;

-- ── 6. XP und Münzen buchen, ohne die Serie anzufassen ───────────────────────
-- Nachfolger von book_round_reward (PROJ-161): Die Serie schreibt jetzt
-- apply_learning_day. book_round_reward bleibt für den alten Code bis zum
-- Deploy bestehen und wird in einer späteren Aufräum-Migration entfernt.

CREATE OR REPLACE FUNCTION public.book_reward(
  p_user_id uuid,
  p_xp      integer,
  p_coins   integer  -- darf negativ sein (Joker, verlorene Wette)
)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $$
  UPDATE public.profiles
     SET total_xp     = coalesce(total_xp, 0) + p_xp,
         coin_balance = greatest(0, coin_balance + p_coins)
   WHERE id = p_user_id
  RETURNING jsonb_build_object('total_xp', total_xp, 'coin_balance', coin_balance);
$$;

REVOKE ALL ON FUNCTION public.book_reward(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.book_reward(uuid, integer, integer) TO service_role;

-- ── 7. Freeze kaufen (Azubi selbst) ──────────────────────────────────────────
-- Atomar: Zeile sperren, Gratis-Woche nachholen, Vorrat und Münzen prüfen,
-- beides in einem Schritt buchen. Zwei Tabs gleichzeitig warten auf die
-- Sperre – der zweite sieht den neuen Stand.

CREATE OR REPLACE FUNCTION public.buy_streak_freeze()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_id  uuid := auth.uid();
  v_today    date := (now() AT TIME ZONE 'Europe/Berlin')::date;
  v_week     date := date_trunc('week', (now() AT TIME ZONE 'Europe/Berlin'))::date;
  v_freezes  smallint;
  v_credit   date;
  v_balance  integer;
  v_dept     uuid;
  v_price    integer;
  v_credited boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT streak_freezes, freeze_credit_week, coin_balance, coalesce(department_id, fallback_department_id())
    INTO v_freezes, v_credit, v_balance, v_dept
    FROM profiles
   WHERE id = v_user_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  -- Gratis-Woche nachholen (gleiche Regel wie applyWeeklyCredit)
  IF v_credit IS NULL OR v_credit < v_week THEN
    IF v_freezes < 2 THEN
      v_freezes := v_freezes + 1;
      v_credited := true;
    END IF;
    v_credit := v_week;
  END IF;

  SELECT coalesce(freeze_price, 30) INTO v_price FROM departments WHERE id = v_dept;
  v_price := coalesce(v_price, 30);

  IF v_freezes >= 2 THEN
    -- Gutschrift trotzdem speichern, sonst zeigt der Shop einen anderen Stand
    UPDATE profiles SET streak_freezes = v_freezes, freeze_credit_week = v_credit WHERE id = v_user_id;
    IF v_credited THEN
      INSERT INTO streak_freeze_ledger (user_id, delta, reason, day) VALUES (v_user_id, 1, 'weekly', v_today);
    END IF;
    RETURN jsonb_build_object('ok', false, 'error', 'freeze_stock_full',
                              'freezes', v_freezes, 'coin_balance', v_balance, 'price', v_price);
  END IF;

  IF coalesce(v_balance, 0) < v_price THEN
    UPDATE profiles SET streak_freezes = v_freezes, freeze_credit_week = v_credit WHERE id = v_user_id;
    IF v_credited THEN
      INSERT INTO streak_freeze_ledger (user_id, delta, reason, day) VALUES (v_user_id, 1, 'weekly', v_today);
    END IF;
    RETURN jsonb_build_object('ok', false, 'error', 'insufficient_funds',
                              'freezes', v_freezes, 'coin_balance', v_balance, 'price', v_price);
  END IF;

  UPDATE profiles
     SET streak_freezes     = v_freezes + 1,
         freeze_credit_week = v_credit,
         coin_balance       = coin_balance - v_price
   WHERE id = v_user_id
  RETURNING streak_freezes, coin_balance INTO v_freezes, v_balance;

  IF v_credited THEN
    INSERT INTO streak_freeze_ledger (user_id, delta, reason, day) VALUES (v_user_id, 1, 'weekly', v_today);
  END IF;
  INSERT INTO streak_freeze_ledger (user_id, delta, reason, day, coins_paid)
  VALUES (v_user_id, 1, 'purchase', v_today, v_price);

  RETURN jsonb_build_object('ok', true, 'freezes', v_freezes, 'coin_balance', v_balance, 'price', v_price);
END;
$$;

REVOKE ALL ON FUNCTION public.buy_streak_freeze() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.buy_streak_freeze() TO authenticated;

-- ── 8. Badge „Zweiter Tag“ ───────────────────────────────────────────────────
-- Vor „Feuerstarter“ einsortieren, dann rückwirkend still vergeben.

UPDATE public.badges SET sort_order = sort_order + 1 WHERE sort_order >= 4;

INSERT INTO public.badges (id, name, description, icon, sort_order, rule, threshold)
VALUES ('second_day', 'Zweiter Tag', '2 Tage in Folge gelernt', '🌱', 4, 'streak', 2)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_badges (user_id, badge_id, is_retroactive)
SELECT p.id, 'second_day', true
  FROM public.profiles p
 WHERE coalesce(p.longest_streak, 0) >= 2
   AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p.id)
   AND NOT EXISTS (SELECT 1 FROM public.user_badges ub WHERE ub.user_id = p.id AND ub.badge_id = 'second_day');
