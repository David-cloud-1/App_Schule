-- PROJ-149: Regal des Kollegiums als Liste – leichter finden
--
-- regal_liste bekommt
--   • einen Filter „Von“ (p_von): 'alle' (Vorgabe), 'kollegium' (alles außer den eigenen)
--     oder 'mir' (nur die eigenen). Unbekannte Werte gelten als 'alle'; die Schnittstelle
--     lässt ohnehin nur die drei Werte zu.
--   • zwei Sortierungen: 'titel' (A–Z, Umlaute angeglichen) und 'fach' (A–Z, ohne Fach am
--     Ende), jeweils danach neueste zuerst. 'neueste' und 'geladen' bleiben unverändert.
--
-- Wer was sieht, entscheidet weiterhin allein regal_darf_sehen; daran ändert sich nichts.
-- Die alte Fassung (6 Eingänge) wird entfernt, damit es keine zwei gleichnamigen Funktionen
-- gibt. Aufrufe ohne p_von (Schnellsuche, Einzeltreffer) verhalten sich wie bisher.
--
-- Nichts wird gespeichert. Rückweg: 20261207_proj149_regal_liste_down.sql

BEGIN;

DROP FUNCTION IF EXISTS public.regal_liste(text, uuid, text, text, integer, integer);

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

COMMENT ON FUNCTION public.regal_liste(text, uuid, text, text, integer, integer, text) IS
  'PROJ-53/141/149: Regal des Kollegiums – sichtbare Freigaben mit Suche, Fach, Werkzeug, Von und Sortierung.';

REVOKE ALL ON FUNCTION public.regal_liste(text, uuid, text, text, integer, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.regal_liste(text, uuid, text, text, integer, integer, text) TO authenticated;

COMMIT;
