-- PROJ-156 (Baukasten aufgeräumt): zwei Angaben am Material, keine neue Tabelle.
-- Die Zugriffsregeln (RLS) aus PROJ-51 gelten unverändert.
--
-- 1. Fingerabdrücke der übernommenen Fassung: Prüfsummen (sha256, hex) der Struktur,
--    mit der der Baukasten ohne Entwurf startet. Speichert der Baukasten einen Inhalt
--    mit einem dieser Fingerabdrücke, entfernt der Server den Entwurf, statt ihn zu
--    speichern. Höchstens zwei: der Stand beim Übernehmen und die Übersetzung beim Öffnen.
-- 2. Ausgeblendete Verbesserungsvorschläge („Passt so“): gelten für dieses Material,
--    bis sich die betroffene Stelle ändert. Eine Kopie aus dem Regal beginnt leer.

ALTER TABLE public.werkzeug_ablaeufe
  ADD COLUMN IF NOT EXISTS fassung_fingerabdruecke text[]
    CHECK (fassung_fingerabdruecke IS NULL OR cardinality(fassung_fingerabdruecke) <= 2),
  ADD COLUMN IF NOT EXISTS ausgeblendete_hinweise jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(ausgeblendete_hinweise) = 'array'
      AND jsonb_array_length(ausgeblendete_hinweise) <= 200
      AND octet_length(ausgeblendete_hinweise::text) <= 100000);
