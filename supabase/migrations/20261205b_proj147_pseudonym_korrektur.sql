-- PROJ-147 (B100): einmalige Korrektur der vergebenen Fantasienamen.
-- ERST NACH FREIGABE der Vorschau ausführen (siehe docs/vorschau/proj147-fantasienamen.md).
-- Ändert nur die Endung des Adjektivs; Adjektiv und Nomen bleiben.
-- Protokoll: pseudonym_corrections. Rückweg: 20261205b_proj147_pseudonym_korrektur_down.sql

BEGIN;
SELECT status, count(*) FROM correct_pseudonym_grammar(true) GROUP BY status;
COMMIT;
