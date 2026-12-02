-- PROJ-142: Ausgeblendete Hinweise je Konto
--
-- Je Konto und Hinweis eine Zeile: Wer hat welche Karte wann ausgeblendet.
-- Keine Inhalte. Wieder einblenden = Zeile löschen. Nur eigene Zeilen sind
-- les-, anleg- und löschbar, nur mit Lehrer-Rolle (auch Super-Admin); fremde
-- sieht niemand. Mit dem Konto verschwinden sie (PROJ-60).
--
-- Rein additiv: Der bisherige Code läuft unverändert weiter.
-- Rückweg: 20261203_proj142_ausgeblendete_hinweise_down.sql

BEGIN;

CREATE TABLE IF NOT EXISTS public.ausgeblendete_hinweise (
  owner_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  schluessel      text NOT NULL CHECK (schluessel ~ '^[a-z0-9-]{1,60}$'),
  ausgeblendet_am timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, schluessel)
);

COMMENT ON TABLE public.ausgeblendete_hinweise IS
  'PROJ-142: Ausgeblendete Hinweis-Karten je Konto. Zeile vorhanden = ausgeblendet. Privat je Konto.';

ALTER TABLE public.ausgeblendete_hinweise ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ausgeblendete_hinweise: eigene lesen" ON public.ausgeblendete_hinweise
  FOR SELECT USING (owner_id = auth.uid() AND public.has_teacher_role());
CREATE POLICY "ausgeblendete_hinweise: eigene anlegen" ON public.ausgeblendete_hinweise
  FOR INSERT WITH CHECK (owner_id = auth.uid() AND public.has_teacher_role());
CREATE POLICY "ausgeblendete_hinweise: eigene löschen" ON public.ausgeblendete_hinweise
  FOR DELETE USING (owner_id = auth.uid() AND public.has_teacher_role());
-- Kein Ändern: Eine Zeile wird nur angelegt oder gelöscht.

-- Supabase vergibt auf neue Tabellen automatisch alle Rechte; erst alles entziehen
REVOKE ALL ON public.ausgeblendete_hinweise FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.ausgeblendete_hinweise TO authenticated;

COMMIT;
