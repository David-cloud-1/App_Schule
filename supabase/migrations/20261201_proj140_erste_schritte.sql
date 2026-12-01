-- PROJ-140: „Erste Schritte“ und „Weitermachen“
--
-- 1. erste_schritte: je Konto eine Zeile. Wann wurde welcher Schritt erreicht,
--    wann wurde die Karte ausgeblendet. Keine Inhalte. Nur die eigene Zeile ist
--    les- und schreibbar, nur mit Lehrer-Rolle; auch der Super-Admin sieht
--    fremde nicht. Mit dem Konto verschwindet sie (PROJ-60).
-- 2. graded_assessments.last_edited_at: „zuletzt bearbeitet“, pflegt die
--    Datenbank selbst. Reines Ansehen und Beitritte zählen nicht.
--
-- Rein additiv: Der bisherige Code läuft unverändert weiter.
-- Rückweg: 20261201_proj140_erste_schritte_down.sql

BEGIN;

-- ── 1. Erste Schritte ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.erste_schritte (
  owner_id        uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  faecher_am      timestamptz,
  fragen_am       timestamptz,
  nachweis_am     timestamptz,
  ausprobieren_am timestamptz,
  material_am     timestamptz,
  ausgeblendet_am timestamptz
);

COMMENT ON TABLE public.erste_schritte IS
  'PROJ-140: Stand der Karte „Erste Schritte“ je Konto. Schritt leer = offen; ausgeblendet_am leer = sichtbar. Privat je Konto.';

ALTER TABLE public.erste_schritte ENABLE ROW LEVEL SECURITY;

CREATE POLICY "erste_schritte: eigene lesen" ON public.erste_schritte
  FOR SELECT USING (owner_id = auth.uid() AND public.has_teacher_role());
CREATE POLICY "erste_schritte: eigene anlegen" ON public.erste_schritte
  FOR INSERT WITH CHECK (owner_id = auth.uid() AND public.has_teacher_role());
CREATE POLICY "erste_schritte: eigene ändern" ON public.erste_schritte
  FOR UPDATE USING (owner_id = auth.uid() AND public.has_teacher_role())
  WITH CHECK (owner_id = auth.uid() AND public.has_teacher_role());
-- Kein Löschen: Die Zeile verschwindet nur mit dem Konto.

-- Supabase vergibt auf neue Tabellen automatisch alle Rechte; erst alles entziehen
REVOKE ALL ON public.erste_schritte FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.erste_schritte TO authenticated;

-- Ein erreichter Schritt bleibt erreicht (A3), auch wenn zwei Geräte
-- gleichzeitig schreiben: Der erste Zeitpunkt gilt.
CREATE OR REPLACE FUNCTION public.erste_schritte_bleiben()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  NEW.faecher_am      := COALESCE(OLD.faecher_am, NEW.faecher_am);
  NEW.fragen_am       := COALESCE(OLD.fragen_am, NEW.fragen_am);
  NEW.nachweis_am     := COALESCE(OLD.nachweis_am, NEW.nachweis_am);
  NEW.ausprobieren_am := COALESCE(OLD.ausprobieren_am, NEW.ausprobieren_am);
  NEW.material_am     := COALESCE(OLD.material_am, NEW.material_am);
  RETURN NEW;
END
$$;
REVOKE ALL ON FUNCTION public.erste_schritte_bleiben() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS erste_schritte_bleiben ON public.erste_schritte;
CREATE TRIGGER erste_schritte_bleiben
  BEFORE UPDATE ON public.erste_schritte
  FOR EACH ROW EXECUTE FUNCTION public.erste_schritte_bleiben();

-- ── 2. Nachweis: zuletzt bearbeitet ─────────────────────────────────────────

ALTER TABLE public.graded_assessments ADD COLUMN IF NOT EXISTS last_edited_at timestamptz;

-- Bestand: Anlegedatum
UPDATE public.graded_assessments SET last_edited_at = created_at WHERE last_edited_at IS NULL;

ALTER TABLE public.graded_assessments
  ALTER COLUMN last_edited_at SET DEFAULT now(),
  ALTER COLUMN last_edited_at SET NOT NULL;

COMMENT ON COLUMN public.graded_assessments.last_edited_at IS
  'PROJ-140: zuletzt bearbeitet. Setzt allein der Trigger graded_assessments_touch; Ansehen und Beitritte zählen nicht.';

CREATE OR REPLACE FUNCTION public.graded_assessments_touch()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  -- Felder, deren Änderung kein Bearbeiten ist
  v_ohne text[] := ARRAY['last_edited_at', 'creator_viewed_at', 'group_join_counter',
                         'auto_closed_at', 'created_by', 'shared_with_department',
                         'copied_from_id'];
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.last_edited_at := now();
  ELSIF (to_jsonb(NEW) - v_ohne) IS DISTINCT FROM (to_jsonb(OLD) - v_ohne) THEN
    NEW.last_edited_at := now();
  ELSE
    NEW.last_edited_at := OLD.last_edited_at;
  END IF;
  RETURN NEW;
END
$$;
REVOKE ALL ON FUNCTION public.graded_assessments_touch() FROM PUBLIC, anon, authenticated;

-- Läuft alphabetisch nach graded_assessments_guard
DROP TRIGGER IF EXISTS graded_assessments_touch ON public.graded_assessments;
CREATE TRIGGER graded_assessments_touch
  BEFORE INSERT OR UPDATE ON public.graded_assessments
  FOR EACH ROW EXECUTE FUNCTION public.graded_assessments_touch();

-- „Weitermachen“: eigene Entwürfe, zuletzt bearbeitete zuerst
CREATE INDEX IF NOT EXISTS graded_assessments_entwuerfe_idx
  ON public.graded_assessments (created_by, last_edited_at DESC)
  WHERE status = 'draft';

COMMIT;
