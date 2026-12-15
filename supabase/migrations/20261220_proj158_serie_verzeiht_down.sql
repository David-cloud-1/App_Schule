-- PROJ-158 rückgängig. Erst den alten Code ausliefern, dann einspielen.

DELETE FROM public.user_badges WHERE badge_id = 'second_day';
DELETE FROM public.badges WHERE id = 'second_day';
UPDATE public.badges SET sort_order = sort_order - 1 WHERE sort_order >= 5;

DROP FUNCTION IF EXISTS public.buy_streak_freeze();
DROP FUNCTION IF EXISTS public.book_reward(uuid, integer, integer);
DROP FUNCTION IF EXISTS public.take_freeze_notice(uuid);
DROP FUNCTION IF EXISTS public.apply_learning_day(uuid, date, smallint, date, date, integer, integer, smallint, date, boolean, smallint);

DROP TABLE IF EXISTS public.streak_freeze_ledger;

ALTER TABLE public.departments DROP COLUMN IF EXISTS freeze_price;

ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS freeze_rescue_notice,
  DROP COLUMN IF EXISTS freeze_credit_week,
  DROP COLUMN IF EXISTS streak_freezes;
