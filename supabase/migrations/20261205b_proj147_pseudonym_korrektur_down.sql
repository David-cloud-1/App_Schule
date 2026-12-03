-- Rückweg zu 20261205b_proj147_pseudonym_korrektur.sql: alte Namen zurück, Protokoll leeren.

BEGIN;

UPDATE profiles p
SET pseudonym = c.old_pseudonym
FROM pseudonym_corrections c
WHERE c.profile_id = p.id AND p.pseudonym = c.new_pseudonym;

DELETE FROM pseudonym_corrections;

COMMIT;
