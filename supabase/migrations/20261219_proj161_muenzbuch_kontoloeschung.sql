-- PROJ-161 QA BUG-1: Das Münzbuch der Duelle hängt jetzt an auth.users.
-- Wird ein Konto gelöscht (PROJ-60), verschwinden seine Zeilen mit – es bleibt
-- keine Kennung der Person zurück. Die Zeilen der anderen Person (Erstattung,
-- Auszahlung) bleiben; die schreibt der Lösch-Trigger an `duels` ohnehin nur
-- für Konten, die es noch gibt.

-- Zeilen von schon gelöschten Konten (vor dieser Migration) entfernen
DELETE FROM public.duel_coin_ledger l
 WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = l.user_id);

ALTER TABLE public.duel_coin_ledger DROP CONSTRAINT IF EXISTS duel_coin_ledger_user_id_fkey;
ALTER TABLE public.duel_coin_ledger
  ADD CONSTRAINT duel_coin_ledger_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
