DROP FUNCTION IF EXISTS public.push_card_shown(uuid);
ALTER TABLE public.push_reminder_state
  DROP COLUMN IF EXISTS card_shown_count,
  DROP COLUMN IF EXISTS card_first_shown_at,
  DROP COLUMN IF EXISTS card_last_shown_at;
