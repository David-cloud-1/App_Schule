-- PROJ-161, Schritt 1: Rundenlohn als „plus X / minus X“ buchen.
--
-- Bisher lasen Quiz und Blitzrunde den Münzstand, rechneten und schrieben das
-- Ergebnis zurück. Fiel dazwischen eine andere Buchung (Shop, Duell, Einsatz),
-- wurde sie überschrieben. Diese Funktion addiert in einem Schritt.
--
-- VOR dem Ausliefern des Codes einspielen.

CREATE OR REPLACE FUNCTION public.book_round_reward(
  p_user_id uuid,
  p_xp      integer,
  p_coins   integer,  -- darf negativ sein (Joker, verlorene Wette)
  p_streak  integer,
  p_longest integer,
  p_day     date
)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $$
  UPDATE public.profiles
     SET total_xp          = coalesce(total_xp, 0) + p_xp,
         coin_balance      = greatest(0, coin_balance + p_coins),
         current_streak    = p_streak,
         longest_streak    = greatest(coalesce(longest_streak, 0), p_longest),
         last_session_date = p_day
   WHERE id = p_user_id
  RETURNING jsonb_build_object('total_xp', total_xp, 'coin_balance', coin_balance);
$$;

-- Nur der Server darf buchen.
REVOKE ALL ON FUNCTION public.book_round_reward(uuid, integer, integer, integer, integer, date)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.book_round_reward(uuid, integer, integer, integer, integer, date)
  TO service_role;
