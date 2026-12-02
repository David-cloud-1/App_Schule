-- Rückweg zu 20261202b_proj141_suche_schneller.sql
BEGIN;

DROP FUNCTION IF EXISTS public.fragen_suchen(jsonb);

CREATE OR REPLACE FUNCTION public.regal_liste(p_suche text, p_fach uuid, p_werkzeug text, p_sort text, p_limit integer, p_offset integer)
 RETURNS TABLE(freigabe_id uuid, titel text, werkzeug text, format text, fach_id uuid, fach_name text, notiz text, besitzer_name text, von_mir boolean, mit_mir_geteilt boolean, hat_datei boolean, anpassbar boolean, geladen bigint, geteilt_am timestamp with time zone, gesamt bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_muster text := NULL;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_teacher_role() THEN
    RETURN;
  END IF;
  IF p_suche IS NOT NULL AND btrim(p_suche) <> '' THEN
    v_muster := '%' || replace(replace(replace(btrim(left(p_suche, 100)), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  END IF;

  RETURN QUERY
  WITH sichtbar AS (
    SELECT
      f.id AS fid,
      coalesce(nullif(btrim(a.titel), ''), nullif(btrim(a.ergebnis->>'titel'), ''), 'Material') AS t,
      a.werkzeug AS w,
      a.ergebnis->>'format' AS fmt,
      f.fach_id AS fid_fach,
      s.name AS fname,
      f.notiz AS n,
      coalesce(nullif(btrim(pr.display_name), ''), 'Lehrkraft') AS bname,
      (f.owner_id = auth.uid()) AS ichbins,
      (f.stufe = 'ausgewaehlte' AND f.owner_id <> auth.uid()) AS persoenlich,
      (a.ergebnis IS NOT NULL AND a.ergebnis->'texte'->0 IS NULL) AS datei,
      -- Anpassen geht nur mit Antwort, Prüfbericht und Bilder-Auszug, und nie am eigenen Material
      (f.owner_id <> auth.uid() AND a.antwort IS NOT NULL AND a.pruefung IS NOT NULL AND a.auszug_am IS NOT NULL) AS anp,
      (SELECT count(*) FROM regal_downloads d WHERE d.freigabe_id = f.id) AS anzahl,
      f.geteilt_am AS am
    FROM regal_freigaben f
    JOIN werkzeug_ablaeufe a ON a.id = f.ablauf_id
    JOIN profiles pr ON pr.id = f.owner_id
    LEFT JOIN subjects s ON s.id = f.fach_id
    WHERE a.status = 'fertig'
      AND public.regal_darf_sehen(f.id)
      AND (p_fach IS NULL OR f.fach_id = p_fach)
      AND (p_werkzeug IS NULL OR p_werkzeug = '' OR a.werkzeug = p_werkzeug)
      AND (
        v_muster IS NULL
        OR coalesce(a.titel, a.ergebnis->>'titel', '') ILIKE v_muster ESCAPE '\'
        OR coalesce(f.notiz, '') ILIKE v_muster ESCAPE '\'
      )
  )
  SELECT sv.fid, sv.t, sv.w, sv.fmt, sv.fid_fach, sv.fname, sv.n, sv.bname, sv.ichbins, sv.persoenlich,
         sv.datei, sv.anp, sv.anzahl, sv.am, count(*) OVER ()
  FROM sichtbar sv
  ORDER BY
    CASE WHEN p_sort = 'geladen' THEN sv.anzahl END DESC NULLS LAST,
    sv.am DESC,
    sv.fid
  LIMIT least(greatest(coalesce(p_limit, 30), 1), 100)
  OFFSET greatest(coalesce(p_offset, 0), 0);
END;
$function$;

CREATE OR REPLACE FUNCTION public.schnellsuche_nutzer(
  p_woerter     text[],
  p_bereiche    uuid[],
  p_nur_azubis  boolean,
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

REVOKE ALL ON FUNCTION public.schnellsuche_nutzer(text[], uuid[], boolean, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.schnellsuche_nutzer(text[], uuid[], boolean, integer) TO service_role;

COMMIT;
