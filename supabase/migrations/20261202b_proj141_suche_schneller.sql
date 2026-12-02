-- PROJ-141 (QA-Korrekturen BUG-1, BUG-2, BUG-3, BUG-8): schnellere und genauere Suche
--
-- 1. fragen_suchen(p_woerter): Fragen, in denen jedes Wort (in einer seiner Schreibweisen)
--    im Fragetext oder in einer Antwort vorkommt. Liefert Zeilen von `questions`, damit
--    Aufrufer wie gewohnt einbetten, filtern, sortieren und blättern können. Ersetzt die
--    langen Listen von Antwort-Kennungen in der Adresse (scheiterten ab 5 Wörtern) und die
--    langsame Antwortsuche über den Zeilenschutz (bis 1,4 s je Wort).
--    * p_woerter: JSON-Liste je Wort mit seinen Schreibweisen, z. B.
--      [["abschlussprüfung","abschlusspruefung"],["frachtbrief"]]. Höchstens 6 Wörter,
--      je höchstens 16 Schreibweisen à 100 Zeichen. `%`, `_` und `\` gelten wörtlich.
--    * Sichtbarkeit wie die Zeilenregel questions_read: nur Lehrer-Rollen; private
--      Nachweis-Fragen nur für den Super-Admin und die Besitzerin bzw. den Besitzer.
--      Gelöschte Fragen nie. Alles Weitere (Bereich, Fach im Papierkorb, nur nicht-private
--      für Lehrkräfte) setzt der Aufrufer wie bisher als Filter.
--
-- 2. regal_liste: Die Suche nimmt Wörter einzeln (alle müssen in Titel oder Notiz stehen)
--    und gleicht Umlaute an (ä = ae …). Sonst unverändert.
--
-- 3. schnellsuche_nutzer: Der angezeigte Name ist zuerst der Anzeigename – denselben
--    durchsucht die Nutzerliste, so findet „Alle anzeigen“ die Person dort wieder.
--
-- Nichts wird gespeichert. Rückweg: 20261202b_proj141_suche_schneller_down.sql

BEGIN;

-- ── 1. Fragen suchen ──────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fragen_suchen(p_woerter jsonb)
RETURNS SETOF public.questions
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_admin boolean;
BEGIN
  IF v_uid IS NULL OR NOT public.has_teacher_role() THEN
    RETURN;
  END IF;
  IF p_woerter IS NULL OR jsonb_typeof(p_woerter) <> 'array' THEN
    RETURN;
  END IF;
  v_admin := public.is_admin();

  RETURN QUERY
  WITH wort AS MATERIALIZED (
    SELECT x.ord,
           ARRAY(
             SELECT '%' || replace(replace(replace(lower(left(v, 100)), '\', '\\'), '%', '\%'), '_', '\_') || '%'
             FROM jsonb_array_elements_text(x.e) AS v
             WHERE btrim(v) <> ''
             LIMIT 16
           ) AS muster
    FROM jsonb_array_elements(p_woerter) WITH ORDINALITY AS x(e, ord)
    WHERE jsonb_typeof(x.e) = 'array' AND x.ord <= 6
  ),
  gueltig AS MATERIALIZED (
    SELECT * FROM wort WHERE cardinality(muster) > 0
  ),
  fund AS (
    SELECT a.question_id AS qid, g.ord
    FROM answer_options a
    JOIN gueltig g ON lower(a.option_text) LIKE ANY (g.muster)
    UNION
    SELECT q.id, g.ord
    FROM questions q
    JOIN gueltig g ON lower(q.question_text) LIKE ANY (g.muster)
    WHERE q.deleted_at IS NULL
  ),
  passend AS (
    SELECT qid FROM fund GROUP BY qid
    HAVING count(*) = (SELECT count(*) FROM gueltig)
  )
  SELECT q.*
  FROM questions q
  JOIN passend p ON p.qid = q.id
  WHERE q.deleted_at IS NULL
    AND (SELECT count(*) FROM gueltig) > 0
    -- wie questions_read: privat nur Super-Admin oder Besitzer/in, sonst jede Lehrer-Rolle
    AND (NOT q.is_private OR v_admin OR q.owner_id = v_uid);
END;
$$;

COMMENT ON FUNCTION public.fragen_suchen(jsonb) IS
  'PROJ-141: Fragen nach Wörtern (Fragetext oder Antwort, alle Wörter). Sichtbarkeit wie questions_read.';

REVOKE ALL ON FUNCTION public.fragen_suchen(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fragen_suchen(jsonb) TO authenticated, service_role;

-- ── 2. Regal: Wörter einzeln, Umlaute angeglichen ─────────────────────────────
CREATE OR REPLACE FUNCTION public.regal_liste(p_suche text, p_fach uuid, p_werkzeug text, p_sort text, p_limit integer, p_offset integer)
 RETURNS TABLE(freigabe_id uuid, titel text, werkzeug text, format text, fach_id uuid, fach_name text, notiz text, besitzer_name text, von_mir boolean, mit_mir_geteilt boolean, hat_datei boolean, anpassbar boolean, geladen bigint, geteilt_am timestamp with time zone, gesamt bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_woerter text[] := '{}';
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_teacher_role() THEN
    RETURN;
  END IF;
  IF p_suche IS NOT NULL AND btrim(p_suche) <> '' THEN
    -- PROJ-141: jedes Wort einzeln (höchstens 6), Groß/Klein und ä/ae egal, `%` und `_` wörtlich
    SELECT coalesce(array_agg(public.schnellsuche_falten(w)), '{}') INTO v_woerter
    FROM (
      SELECT w FROM regexp_split_to_table(btrim(left(p_suche, 100)), '\s+') AS w WHERE w <> '' LIMIT 6
    ) x;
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
      AND NOT EXISTS (
        SELECT 1 FROM unnest(v_woerter) AS wort
        WHERE strpos(
          public.schnellsuche_falten(coalesce(a.titel, a.ergebnis->>'titel', '') || ' ' || coalesce(f.notiz, '')),
          wort
        ) = 0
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

-- ── 3. Nutzer: Anzeigename zuerst ─────────────────────────────────────────────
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
    -- Anzeigename zuerst: ihn zeigt und durchsucht die Nutzerliste
    SELECT k.*, coalesce(k.anzeige, k.voll) AS n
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
