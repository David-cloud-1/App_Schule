-- PROJ-141: Schnellsuche findet auch Nutzer
--
-- Eine Lesefunktion, die Konten nach Name oder E-Mail sucht. Die E-Mail liegt
-- in auth.users; die Nutzerliste lädt dafür heute alle Konten seitenweise, das
-- ist für eine Tippsuche zu langsam.
--
-- * Gibt nur Kennung, Namen (oder die E-Mail, wenn kein Name da ist), Bereich
--   und die Gesamtzahl zurück. Keine Rolle, keine XP, keine Anmeldedaten.
-- * Die Bereichs- und Rollenregeln der Nutzerliste setzt der Aufrufer (Server)
--   über p_bereiche und p_nur_azubis. Deshalb darf NUR der Server (service_role)
--   die Funktion aufrufen; angemeldete Nutzer und Azubis erreichen sie nie.
-- * Jedes Wort (vom Server klein geschrieben, ä → ae …) muss in Name oder
--   E-Mail vorkommen. Verglichen wird wörtlich (strpos), `%` und `_` sind
--   also keine Platzhalter.
-- * Nichts wird gespeichert oder protokolliert.
--
-- Rein additiv. Rückweg: 20261202_proj141_schnellsuche_nutzer_down.sql

BEGIN;

CREATE OR REPLACE FUNCTION public.schnellsuche_falten(p_text text)
RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE
SET search_path = public, pg_temp
AS $$
  SELECT replace(replace(replace(replace(lower(coalesce(p_text, '')), 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'), 'ß', 'ss')
$$;

CREATE OR REPLACE FUNCTION public.schnellsuche_nutzer(
  p_woerter     text[],
  p_bereiche    uuid[],   -- NULL = alle Bereiche (auch Konten ohne Bereich)
  p_nur_azubis  boolean,  -- Lehrkräfte sehen in der Nutzerliste nur Azubis mit Bereich
  p_limit       integer
)
RETURNS TABLE (
  id             uuid,
  name           text,
  email          text,
  department_id  uuid,
  gesamt         bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_woerter text[];
BEGIN
  -- Höchstens 6 nicht-leere Wörter, je höchstens 100 Zeichen
  SELECT coalesce(array_agg(left(w, 100)), '{}') INTO v_woerter
  FROM (
    SELECT w FROM unnest(coalesce(p_woerter, '{}')) AS w WHERE btrim(w) <> '' LIMIT 6
  ) x;
  IF cardinality(v_woerter) = 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH konten AS (
    SELECT
      p.id AS pid,
      nullif(btrim(concat_ws(' ', nullif(btrim(p.first_name), ''), nullif(btrim(p.last_name), ''))), '') AS voll,
      nullif(btrim(p.display_name), '') AS anzeige,
      u.email::text AS mail,
      p.department_id AS dep,
      p.role AS rolle
    FROM profiles p
    JOIN auth.users u ON u.id = p.id
    WHERE p.linked_main_user_id IS NULL
      AND (NOT coalesce(p_nur_azubis, true) OR (p.role = 'student' AND p.department_id IS NOT NULL))
      AND (p_bereiche IS NULL OR p.department_id = ANY (p_bereiche))
  ),
  treffer AS (
    SELECT k.*, coalesce(k.voll, k.anzeige) AS n
    FROM konten k
    WHERE (k.voll IS NOT NULL OR k.anzeige IS NOT NULL OR k.mail IS NOT NULL)
      AND NOT EXISTS (
        SELECT 1 FROM unnest(v_woerter) AS w
        WHERE strpos(
          public.schnellsuche_falten(concat_ws(' ', k.voll, k.anzeige, k.mail)),
          public.schnellsuche_falten(w)
        ) = 0
      )
  )
  SELECT
    t.pid,
    t.n,
    CASE WHEN t.n IS NULL THEN t.mail END,
    t.dep,
    count(*) OVER ()
  FROM treffer t
  ORDER BY
    (strpos(public.schnellsuche_falten(coalesce(t.n, t.mail)), public.schnellsuche_falten(v_woerter[1])) = 1) DESC,
    lower(coalesce(t.n, t.mail)),
    t.pid
  LIMIT least(greatest(coalesce(p_limit, 10), 1), 40);
END;
$$;

COMMENT ON FUNCTION public.schnellsuche_nutzer(text[], uuid[], boolean, integer) IS
  'PROJ-141: Konten nach Name/E-Mail für die Schnellsuche. Nur service_role; Rechte setzt der Server wie in der Nutzerliste.';

REVOKE ALL ON FUNCTION public.schnellsuche_nutzer(text[], uuid[], boolean, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.schnellsuche_nutzer(text[], uuid[], boolean, integer) TO service_role;
REVOKE ALL ON FUNCTION public.schnellsuche_falten(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.schnellsuche_falten(text) TO authenticated, service_role;

COMMIT;
