-- PROJ-156 zurücknehmen
ALTER TABLE public.werkzeug_ablaeufe
  DROP COLUMN IF EXISTS fassung_fingerabdruecke,
  DROP COLUMN IF EXISTS ausgeblendete_hinweise;
