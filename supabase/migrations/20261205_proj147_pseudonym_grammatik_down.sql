-- Rückweg zu 20261205_proj147_pseudonym_grammatik.sql
-- Stellt zuerst korrigierte Namen wieder her (falls die Korrektur lief),
-- dann die Fassung von generate_unique_pseudonym() aus PROJ-22.

BEGIN;

UPDATE profiles p
SET pseudonym = c.old_pseudonym
FROM pseudonym_corrections c
WHERE c.profile_id = p.id AND p.pseudonym = c.new_pseudonym;

DROP FUNCTION correct_pseudonym_grammar(boolean);
DROP TABLE pseudonym_corrections;

CREATE OR REPLACE FUNCTION generate_unique_pseudonym(p_department_id uuid DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  adjectives TEXT[] := ARRAY[
    'Schneller','Stiller','Mutiger','Kühner','Flinker','Weiser','Starker','Treuer',
    'Wilder','Eiserner','Wacher','Freier','Stolzer','Rasender','Tapferer','Leiser',
    'Kluger','Edler','Beherzter','Furchtloser','Präziser','Fixer','Agiler','Dynamischer',
    'Stabiler','Robuster','Unerschrockener','Gewandter','Entschlossener','Erfahrener',
    'Cleverer','Geschickter','Wendiger','Ausdauernder','Beharrlicher','Ehrgeiziger',
    'Fleißiger','Pünktlicher','Sorgfältiger','Tüchtiger','Tatkräftiger','Konzentrierter',
    'Effizienter','Schneidiger','Kerniger','Überlegener','Siegreicher','Unaufhaltsamer',
    'Stürmischer','Kraftvoller','Gewaltiger','Mächtiger','Majestätischer','Legendärer',
    'Ehrenhafter','Rüstiger','Wackerer','Feuriger','Leidenschaftlicher','Begeisterter',
    'Motivierter','Zielstrebiger','Fröhlicher','Frischer','Lebhafter','Schwungvoller',
    'Aufmerksamer','Gewissenhafter','Verlässlicher','Standhafter','Gewiefter',
    'Schlagfertiger','Trittsicherer','Seefester','Erprobter','Unverzagter',
    'Besonnener','Nachdenklicher','Behäbiger','Unermüdlicher'
  ];
  -- Neutraler Rückfall, falls ein Bereich (noch) keine Nomen hat
  fallback_nouns TEXT[] := ARRAY[
    'Entdecker','Lerner','Planer','Profi','Stratege','Macher','Navigator',
    'Kompass','Pionier','Tüftler','Denker','Könner','Aufsteiger','Champion'
  ];
  nouns TEXT[];
  candidate TEXT;
  attempts INT := 0;
BEGIN
  SELECT pseudonym_nouns INTO nouns
  FROM departments
  WHERE id = COALESCE(p_department_id, fallback_department_id());

  IF nouns IS NULL OR array_length(nouns, 1) IS NULL THEN
    nouns := fallback_nouns;
  END IF;

  LOOP
    attempts := attempts + 1;
    IF attempts > 200 THEN
      RAISE EXCEPTION 'Kein eindeutiger Pseudonym nach 200 Versuchen generierbar';
    END IF;
    candidate := adjectives[1 + floor(random() * array_length(adjectives, 1))::int]
                 || ' '
                 || nouns[1 + floor(random() * array_length(nouns, 1))::int];
    IF NOT EXISTS (SELECT 1 FROM profiles WHERE pseudonym = candidate) THEN
      RETURN candidate;
    END IF;
  END LOOP;
END;
$$;

DROP FUNCTION pseudonym_adjective(text, text);
ALTER TABLE departments DROP COLUMN pseudonym_noun_genders;

COMMIT;
