-- Rückweg zu PROJ-150: Azubi-Links wieder nur für eigene Materialien (Stand PROJ-67/PROJ-149).
-- Regal-Links (Ersteller ≠ Besitzerin) werden dabei abgeschaltet, damit wieder
-- höchstens ein aktiver Link je Material gilt.

BEGIN;

-- Auslöser und neue Funktionen entfernen
DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.regal_freigaben;
DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.regal_freigabe_bereiche;
DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.regal_freigabe_personen;
DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.teacher_subject_assignments;
DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.profiles;
DROP TRIGGER IF EXISTS werkzeug_links_freigabe_weg ON public.regal_freigaben;
DROP FUNCTION IF EXISTS public.werkzeug_links_abgleich_freigabe();
DROP FUNCTION IF EXISTS public.werkzeug_links_abgleich_person();
DROP FUNCTION IF EXISTS public.werkzeug_links_freigabe_weg();
DROP FUNCTION IF EXISTS public.werkzeug_links_regal_abgleich(uuid, uuid);
DROP FUNCTION IF EXISTS public.regal_link_abschalten(uuid);
DROP FUNCTION IF EXISTS public.regal_link_erzeugen(uuid);
DROP FUNCTION IF EXISTS public.regal_link_lesen(uuid);
DROP FUNCTION IF EXISTS public.regal_link_material(uuid);
DROP FUNCTION IF EXISTS public.link_fremde_anzahl(uuid);

-- Regal-Links abschalten, dann wieder „ein aktiver Link je Material“
UPDATE public.werkzeug_links l
   SET abgeschaltet_am = now()
  FROM public.werkzeug_ablaeufe a
 WHERE a.id = l.ablauf_id AND l.owner_id <> a.owner_id AND l.abgeschaltet_am IS NULL;
DROP INDEX IF EXISTS public.werkzeug_links_ein_aktiver_je_person_idx;
DROP INDEX IF EXISTS public.werkzeug_links_freigabe_idx;
DROP INDEX IF EXISTS public.werkzeug_links_ablauf_idx;
CREATE UNIQUE INDEX IF NOT EXISTS werkzeug_links_ein_aktiver_idx
  ON public.werkzeug_links (ablauf_id) WHERE abgeschaltet_am IS NULL;
ALTER TABLE public.werkzeug_links DROP COLUMN IF EXISTS freigabe_id;

-- Regal-Regel wieder nur für „ich“
CREATE OR REPLACE FUNCTION public.regal_in_bereich(p_department_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
           SELECT 1 FROM teacher_subject_assignments
           WHERE teacher_id = auth.uid() AND department_id = p_department_id
         )
      OR EXISTS (
           SELECT 1 FROM profiles
           WHERE id = auth.uid()
             AND role IN ('teacher', 'department_admin', 'admin')
             AND department_id = p_department_id
         )
$$;

CREATE OR REPLACE FUNCTION public.regal_darf_sehen(p_freigabe_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_teacher_role() AND EXISTS (
    SELECT 1
    FROM regal_freigaben f
    JOIN profiles o ON o.id = f.owner_id
    WHERE f.id = p_freigabe_id
      AND f.entnommen_am IS NULL
      AND o.role IN ('teacher', 'department_admin', 'admin')
      AND (
        f.owner_id = auth.uid()
        OR f.stufe = 'alle'
        OR (f.stufe = 'fachbereich' AND EXISTS (
              SELECT 1 FROM regal_freigabe_bereiche b
              WHERE b.freigabe_id = f.id AND public.regal_in_bereich(b.department_id)))
        OR (f.stufe = 'ausgewaehlte' AND EXISTS (
              SELECT 1 FROM regal_freigabe_personen p
              WHERE p.freigabe_id = f.id AND p.teacher_id = auth.uid()))
      )
  )
$$;
DROP FUNCTION IF EXISTS public.regal_darf_sehen_fuer(uuid, uuid);
DROP FUNCTION IF EXISTS public.regal_in_bereich_fuer(uuid, uuid);

CREATE OR REPLACE FUNCTION public.link_erzeugen(p_ablauf_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v_code text;
BEGIN
  IF v_uid IS NULL OR NOT public.has_teacher_role() THEN
    RAISE EXCEPTION 'Nicht erlaubt.' USING ERRCODE = '42501';
  END IF;

  PERFORM 1 FROM werkzeug_ablaeufe
   WHERE id = p_ablauf_id AND owner_id = v_uid AND status = 'fertig' AND ergebnis IS NOT NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dieses Material gibt es nicht mehr oder es ist noch nicht fertig.' USING ERRCODE = 'P0002';
  END IF;

  PERFORM 1 FROM werkzeug_ablaeufe
   WHERE id = p_ablauf_id
     AND ergebnis->>'format' = 'seite'
     AND lower(coalesce(ergebnis->>'dateiname', '')) LIKE '%.html';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Einen Link für alle gibt es nur bei der Interaktiven Seite.' USING ERRCODE = 'P0001';
  END IF;

  -- 48 Hexzeichen aus zwei Zufalls-UUIDs (über 180 Bit Zufall)
  v_code := left(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 48);

  INSERT INTO werkzeug_links (code, ablauf_id, owner_id)
  VALUES (v_code, p_ablauf_id, v_uid)
  ON CONFLICT (ablauf_id) WHERE abgeschaltet_am IS NULL DO NOTHING;

  RETURN public.link_lesen(p_ablauf_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.link_nachschlagen(p_code text)
RETURNS TABLE (ablauf_id uuid, owner_id uuid, titel text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT a.id, a.owner_id,
         coalesce(nullif(btrim(a.titel), ''), nullif(btrim(a.ergebnis->>'titel'), ''), 'Material')
  FROM werkzeug_links l
  JOIN werkzeug_ablaeufe a ON a.id = l.ablauf_id
  JOIN profiles o ON o.id = l.owner_id
  WHERE l.code = p_code
    AND l.abgeschaltet_am IS NULL
    AND p_code ~ '^[0-9a-f]{48}$'
    AND o.role IN ('teacher', 'department_admin', 'admin')
    AND a.ergebnis IS NOT NULL
    AND a.ergebnis->>'format' = 'seite'
    AND lower(coalesce(a.ergebnis->>'dateiname', '')) LIKE '%.html'
$$;

DROP FUNCTION IF EXISTS public.link_admin_liste(integer, integer);
CREATE OR REPLACE FUNCTION public.link_admin_liste(p_limit integer, p_offset integer)
RETURNS TABLE (
  link_id        uuid,
  titel          text,
  werkzeug       text,
  besitzer_name  text,
  erzeugt_am     timestamptz,
  aufrufe        bigint,
  letzter_aufruf timestamptz,
  gesamt         bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN;
  END IF;
  RETURN QUERY
    SELECT l.id,
           coalesce(nullif(btrim(a.titel), ''), nullif(btrim(a.ergebnis->>'titel'), ''), 'Material'),
           a.werkzeug,
           coalesce(nullif(btrim(pr.display_name), ''), 'Lehrkraft'),
           l.erzeugt_am, l.aufrufe, l.letzter_aufruf,
           count(*) OVER ()
    FROM werkzeug_links l
    JOIN werkzeug_ablaeufe a ON a.id = l.ablauf_id
    JOIN profiles pr ON pr.id = l.owner_id
    WHERE l.abgeschaltet_am IS NULL
    ORDER BY l.erzeugt_am DESC, l.id
    LIMIT least(greatest(coalesce(p_limit, 50), 1), 100)
    OFFSET greatest(coalesce(p_offset, 0), 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.werkzeug_links_rollenentzug()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE werkzeug_links
     SET abgeschaltet_am = now()
   WHERE owner_id = NEW.id AND abgeschaltet_am IS NULL;
  RETURN NEW;
END;
$$;

DROP FUNCTION IF EXISTS public.regal_liste(text, uuid, text, text, integer, integer, text, boolean);
CREATE OR REPLACE FUNCTION public.regal_liste(p_suche text, p_fach uuid, p_werkzeug text, p_sort text, p_limit integer, p_offset integer, p_von text DEFAULT 'alle')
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
      -- PROJ-149: „Von“ – alle, nur Kollegium (nicht die eigenen) oder nur die eigenen
      AND (
        p_von IS NULL OR p_von NOT IN ('kollegium', 'mir')
        OR (p_von = 'kollegium' AND f.owner_id <> auth.uid())
        OR (p_von = 'mir' AND f.owner_id = auth.uid())
      )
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
    -- PROJ-149: Titel A–Z, Fach A–Z (ohne Fach am Ende), danach jeweils neueste zuerst
    CASE WHEN p_sort = 'titel' THEN public.schnellsuche_falten(sv.t) END ASC NULLS LAST,
    CASE WHEN p_sort = 'fach' THEN lower(sv.fname) END ASC NULLS LAST,
    sv.am DESC,
    sv.fid
  LIMIT least(greatest(coalesce(p_limit, 30), 1), 100)
  OFFSET greatest(coalesce(p_offset, 0), 0);
END;
$function$;

REVOKE ALL ON FUNCTION public.link_erzeugen(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_admin_liste(integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_nachschlagen(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.regal_liste(text, uuid, text, text, integer, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_erzeugen(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_admin_liste(integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_nachschlagen(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.regal_liste(text, uuid, text, text, integer, integer, text) TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
