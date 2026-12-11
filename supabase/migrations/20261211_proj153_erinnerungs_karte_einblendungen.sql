-- PROJ-153: Einblendungen der Erinnerungs-Karte je Konto mitzählen.
-- Rein additiv (Standardwerte), der alte Code läuft weiter.
ALTER TABLE public.push_reminder_state
  ADD COLUMN IF NOT EXISTS card_shown_count    integer NOT NULL DEFAULT 0 CHECK (card_shown_count >= 0),
  ADD COLUMN IF NOT EXISTS card_first_shown_at timestamptz,
  ADD COLUMN IF NOT EXISTS card_last_shown_at  timestamptz;

-- Zählt in einem Schritt hoch (kein Lesen-dann-Schreiben, keine Wettlauf-Fehler)
CREATE OR REPLACE FUNCTION public.push_card_shown(p_user_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.push_reminder_state (user_id, card_shown_count, card_first_shown_at, card_last_shown_at, updated_at)
  VALUES (p_user_id, 1, now(), now(), now())
  ON CONFLICT (user_id) DO UPDATE
    SET card_shown_count    = public.push_reminder_state.card_shown_count + 1,
        card_first_shown_at = COALESCE(public.push_reminder_state.card_first_shown_at, now()),
        card_last_shown_at  = now(),
        updated_at          = now();
$$;

REVOKE ALL ON FUNCTION public.push_card_shown(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.push_card_shown(uuid) TO service_role;
