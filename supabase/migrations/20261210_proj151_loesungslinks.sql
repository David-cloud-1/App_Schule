-- PROJ-151: Lösungen per Link teilen.
--
-- Kein neues System: Der Link aus PROJ-67/150 bekommt eine ART.
--  • 'azubis'    = wie bisher, öffentliche Seite /s/<code> (die Einheit selbst)
--  • 'loesungen' = NEU, öffentliche Seite /l/<code> (das Lösungsblatt aus PROJ-136)
-- Höchstens ein aktiver Link je Material, Ersteller UND Art. Alle Ausgeh-Regeln aus
-- PROJ-67/150 (Abschalten, Rollenentzug, Regal-Abgleich, Freigabe gelöscht) gelten
-- unverändert für beide Arten, weil sie nicht nach der Art fragen.
--
-- Die Art-Trennung ist die wichtigste Sicherung: link_nachschlagen (/s/) findet nur
-- 'azubis', loesungslink_nachschlagen (/l/) nur 'loesungen'. Ein Azubi-Code öffnet
-- so nie die Lösungen, ein Lösungscode nie die Einheit.
--
-- Verträglich mit der ausgerollten App: Alle bisherigen Funktionen behalten ihren
-- Namen; die Art ist ein zusätzlicher Parameter mit Vorgabe 'azubis'.
--
-- Rückweg: 20261210_proj151_loesungslinks_down.sql

-- ── 1. Tabelle ─────────────────────────────────────────────────────────────

ALTER TABLE public.werkzeug_links
  ADD COLUMN IF NOT EXISTS art text NOT NULL DEFAULT 'azubis';

ALTER TABLE public.werkzeug_links DROP CONSTRAINT IF EXISTS werkzeug_links_art_check;
ALTER TABLE public.werkzeug_links
  ADD CONSTRAINT werkzeug_links_art_check CHECK (art IN ('azubis', 'loesungen'));

DROP INDEX IF EXISTS public.werkzeug_links_ein_aktiver_je_person_idx;
CREATE UNIQUE INDEX IF NOT EXISTS werkzeug_links_ein_aktiver_je_art_idx
  ON public.werkzeug_links (ablauf_id, owner_id, art) WHERE abgeschaltet_am IS NULL;

-- ── 2. Hilfen ──────────────────────────────────────────────────────────────

-- Gültige Art? (alles andere ist ein Fehler, nie stillschweigend 'azubis')
CREATE OR REPLACE FUNCTION public.link_art_pruefen(p_art text)
RETURNS text
LANGUAGE plpgsql IMMUTABLE
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_art IS NULL OR p_art NOT IN ('azubis', 'loesungen') THEN
    RAISE EXCEPTION 'Unbekannte Art des Links.' USING ERRCODE = '22023';
  END IF;
  RETURN p_art;
END;
$$;

-- Lassen sich aus diesem Material Lösungen ableiten? Gleiche Regel wie die App (PROJ-136):
-- fertig, Interaktive Seite (oder eigene Seite), gespeicherter Inhalt vorhanden.
CREATE OR REPLACE FUNCTION public.link_loesungen_moeglich(a public.werkzeug_ablaeufe)
RETURNS boolean
LANGUAGE sql STABLE
SET search_path = public, pg_temp
AS $$
  SELECT a.status = 'fertig'
     AND a.antwort IS NOT NULL
     AND (a.werkzeug = 'eigen'
          OR coalesce(a.ergebnis->>'format', a.einstellungen->>'format') = 'seite')
$$;

-- ── 3. Eigene Links (PROJ-67) mit Art ─────────────────────────────────────

DROP FUNCTION IF EXISTS public.link_lesen(uuid);
CREATE FUNCTION public.link_lesen(p_ablauf_id uuid, p_art text DEFAULT 'azubis')
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  l werkzeug_links%ROWTYPE;
BEGIN
  PERFORM public.link_art_pruefen(p_art);
  IF auth.uid() IS NULL OR NOT public.has_teacher_role() THEN
    RETURN NULL;
  END IF;
  SELECT * INTO l FROM werkzeug_links
   WHERE ablauf_id = p_ablauf_id AND owner_id = auth.uid() AND art = p_art AND abgeschaltet_am IS NULL;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  RETURN jsonb_build_object(
    'code', l.code, 'erzeugtAm', l.erzeugt_am, 'aufrufe', l.aufrufe, 'letzterAufruf', l.letzter_aufruf);
END;
$$;

DROP FUNCTION IF EXISTS public.link_erzeugen(uuid);
CREATE FUNCTION public.link_erzeugen(p_ablauf_id uuid, p_art text DEFAULT 'azubis')
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v_code text;
  a      werkzeug_ablaeufe%ROWTYPE;
BEGIN
  PERFORM public.link_art_pruefen(p_art);
  IF v_uid IS NULL OR NOT public.has_teacher_role() THEN
    RAISE EXCEPTION 'Nicht erlaubt.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO a FROM werkzeug_ablaeufe
   WHERE id = p_ablauf_id AND owner_id = v_uid AND status = 'fertig' AND ergebnis IS NOT NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dieses Material gibt es nicht mehr oder es ist noch nicht fertig.' USING ERRCODE = 'P0002';
  END IF;

  IF p_art = 'azubis' THEN
    IF NOT (a.ergebnis->>'format' = 'seite' AND lower(coalesce(a.ergebnis->>'dateiname', '')) LIKE '%.html') THEN
      RAISE EXCEPTION 'Einen Link für Azubis gibt es nur bei der Interaktiven Seite.' USING ERRCODE = 'P0001';
    END IF;
  ELSIF NOT public.link_loesungen_moeglich(a) THEN
    RAISE EXCEPTION 'Einen Lösungslink gibt es nur bei Interaktiven Seiten mit gespeichertem Inhalt.' USING ERRCODE = 'P0001';
  END IF;

  -- 48 Hexzeichen aus zwei Zufalls-UUIDs (über 180 Bit Zufall)
  v_code := left(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 48);

  INSERT INTO werkzeug_links (code, ablauf_id, owner_id, art)
  VALUES (v_code, p_ablauf_id, v_uid, p_art)
  ON CONFLICT (ablauf_id, owner_id, art) WHERE abgeschaltet_am IS NULL DO NOTHING;

  RETURN public.link_lesen(p_ablauf_id, p_art);
END;
$$;

DROP FUNCTION IF EXISTS public.link_abschalten(uuid);
CREATE FUNCTION public.link_abschalten(p_ablauf_id uuid, p_art text DEFAULT 'azubis')
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM public.link_art_pruefen(p_art);
  IF auth.uid() IS NULL OR NOT public.has_teacher_role() THEN
    RAISE EXCEPTION 'Nicht erlaubt.' USING ERRCODE = '42501';
  END IF;
  UPDATE werkzeug_links
     SET abgeschaltet_am = now(), abgeschaltet_von = auth.uid()
   WHERE ablauf_id = p_ablauf_id AND owner_id = auth.uid() AND art = p_art AND abgeschaltet_am IS NULL;
END;
$$;

-- link_fremde_anzahl bleibt unverändert: Sie zählt fremde Links JEDER Art, denn
-- „Nur ich“ und Löschen schalten beide Arten ab.

-- ── 4. Links aus dem Regal (PROJ-150) mit Art ─────────────────────────────

-- Gemeinsame Prüfung: sichtbar, fertig. Gibt das Material zurück.
DROP FUNCTION IF EXISTS public.regal_link_material(uuid);
CREATE FUNCTION public.regal_link_material(p_freigabe_id uuid)
RETURNS TABLE (ablauf_id uuid, besitzer uuid, ist_seite boolean, loesungen_moeglich boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_teacher_role() THEN
    RAISE EXCEPTION 'Nicht erlaubt.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.regal_darf_sehen(p_freigabe_id) THEN
    RAISE EXCEPTION 'Dieses Material ist nicht mehr im Regal.' USING ERRCODE = 'P0002';
  END IF;
  RETURN QUERY
    SELECT a.id, a.owner_id,
           (a.ergebnis->>'format' = 'seite' AND lower(coalesce(a.ergebnis->>'dateiname', '')) LIKE '%.html'),
           public.link_loesungen_moeglich(a)
    FROM regal_freigaben f
    JOIN werkzeug_ablaeufe a ON a.id = f.ablauf_id
    WHERE f.id = p_freigabe_id AND a.status = 'fertig' AND a.ergebnis IS NOT NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dieses Material ist nicht mehr im Regal.' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

-- Eigener aktiver Link zu einem Regal-Eintrag. Bei eigenem Material = der eigene Link.
-- Antwort: { eigen, link | null }
DROP FUNCTION IF EXISTS public.regal_link_lesen(uuid);
CREATE FUNCTION public.regal_link_lesen(p_freigabe_id uuid, p_art text DEFAULT 'azubis')
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  m record;
  l werkzeug_links%ROWTYPE;
BEGIN
  PERFORM public.link_art_pruefen(p_art);
  SELECT * INTO m FROM public.regal_link_material(p_freigabe_id);
  IF m.besitzer = auth.uid() THEN
    RETURN jsonb_build_object('eigen', true, 'link', public.link_lesen(m.ablauf_id, p_art));
  END IF;
  SELECT * INTO l FROM werkzeug_links
   WHERE ablauf_id = m.ablauf_id AND owner_id = auth.uid() AND art = p_art
     AND freigabe_id = p_freigabe_id AND abgeschaltet_am IS NULL;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('eigen', false, 'link', NULL);
  END IF;
  RETURN jsonb_build_object('eigen', false, 'link', jsonb_build_object(
    'code', l.code, 'erzeugtAm', l.erzeugt_am, 'aufrufe', l.aufrufe, 'letzterAufruf', l.letzter_aufruf));
END;
$$;

DROP FUNCTION IF EXISTS public.regal_link_erzeugen(uuid);
CREATE FUNCTION public.regal_link_erzeugen(p_freigabe_id uuid, p_art text DEFAULT 'azubis')
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  m record;
  v_code text;
BEGIN
  PERFORM public.link_art_pruefen(p_art);
  SELECT * INTO m FROM public.regal_link_material(p_freigabe_id);
  IF p_art = 'azubis' AND NOT m.ist_seite THEN
    RAISE EXCEPTION 'Einen Link für Azubis gibt es nur bei der Interaktiven Seite.' USING ERRCODE = 'P0001';
  END IF;
  IF p_art = 'loesungen' AND NOT m.loesungen_moeglich THEN
    RAISE EXCEPTION 'Einen Lösungslink gibt es nur bei Interaktiven Seiten mit gespeichertem Inhalt.' USING ERRCODE = 'P0001';
  END IF;
  IF m.besitzer = auth.uid() THEN
    RETURN jsonb_build_object('eigen', true, 'link', public.link_erzeugen(m.ablauf_id, p_art));
  END IF;

  -- Ein noch aktiver Link derselben Person und Art zu einer früheren Freigabe kann es nicht
  -- geben (die Löschung der Freigabe schaltet ihn ab); sicherheitshalber trotzdem abschalten.
  UPDATE werkzeug_links SET abgeschaltet_am = now()
   WHERE ablauf_id = m.ablauf_id AND owner_id = auth.uid() AND art = p_art AND abgeschaltet_am IS NULL
     AND freigabe_id IS DISTINCT FROM p_freigabe_id;

  v_code := left(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 48);
  INSERT INTO werkzeug_links (code, ablauf_id, owner_id, freigabe_id, art)
  VALUES (v_code, m.ablauf_id, auth.uid(), p_freigabe_id, p_art)
  ON CONFLICT (ablauf_id, owner_id, art) WHERE abgeschaltet_am IS NULL DO NOTHING;

  RETURN public.regal_link_lesen(p_freigabe_id, p_art);
END;
$$;

DROP FUNCTION IF EXISTS public.regal_link_abschalten(uuid);
CREATE FUNCTION public.regal_link_abschalten(p_freigabe_id uuid, p_art text DEFAULT 'azubis')
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ablauf uuid;
  v_besitzer uuid;
BEGIN
  PERFORM public.link_art_pruefen(p_art);
  IF auth.uid() IS NULL OR NOT public.has_teacher_role() THEN
    RAISE EXCEPTION 'Nicht erlaubt.' USING ERRCODE = '42501';
  END IF;
  SELECT f.ablauf_id, a.owner_id INTO v_ablauf, v_besitzer
    FROM regal_freigaben f JOIN werkzeug_ablaeufe a ON a.id = f.ablauf_id
   WHERE f.id = p_freigabe_id;
  IF v_ablauf IS NULL THEN
    RETURN; -- Freigabe weg: der Link ist damit schon aus
  END IF;
  IF v_besitzer = auth.uid() THEN
    PERFORM public.link_abschalten(v_ablauf, p_art);
    RETURN;
  END IF;
  UPDATE werkzeug_links
     SET abgeschaltet_am = now(), abgeschaltet_von = auth.uid()
   WHERE ablauf_id = v_ablauf AND owner_id = auth.uid() AND art = p_art AND abgeschaltet_am IS NULL;
END;
$$;

-- ── 5. Öffentliche Auslieferung ────────────────────────────────────────────

-- /s/<code> (Azubis): unverändert bis auf die Art. Ein Lösungscode findet hier nichts.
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
  JOIN profiles b ON b.id = a.owner_id
  WHERE l.code = p_code
    AND l.art = 'azubis'
    AND l.abgeschaltet_am IS NULL
    AND p_code ~ '^[0-9a-f]{48}$'
    AND o.role IN ('teacher', 'department_admin', 'admin')
    AND b.role IN ('teacher', 'department_admin', 'admin')
    AND a.ergebnis IS NOT NULL
    AND a.ergebnis->>'format' = 'seite'
    AND lower(coalesce(a.ergebnis->>'dateiname', '')) LIKE '%.html'
    AND (
      l.owner_id = a.owner_id
      OR (
        l.freigabe_id IS NOT NULL
        AND EXISTS (SELECT 1 FROM regal_freigaben f WHERE f.id = l.freigabe_id AND f.ablauf_id = a.id)
        AND public.regal_darf_sehen_fuer(l.freigabe_id, l.owner_id)
      )
    )
$$;

-- /l/<code> (Lösungen): dieselben Prüfungen bei jedem Aufruf, nur Art 'loesungen'.
-- Liefert, was der Kern für das Lösungsblatt braucht. Die Datei ist NICHT Pflicht
-- (PROJ-151, Abweichung D): Das Blatt entsteht aus dem gespeicherten Inhalt.
CREATE OR REPLACE FUNCTION public.loesungslink_nachschlagen(p_code text)
RETURNS TABLE (ablauf_id uuid, owner_id uuid, titel text, werkzeug text, antwort text, einstellungen jsonb)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT a.id, a.owner_id,
         coalesce(nullif(btrim(a.titel), ''), nullif(btrim(a.ergebnis->>'titel'), ''), 'Material'),
         a.werkzeug, a.antwort, a.einstellungen
  FROM werkzeug_links l
  JOIN werkzeug_ablaeufe a ON a.id = l.ablauf_id
  JOIN profiles o ON o.id = l.owner_id
  JOIN profiles b ON b.id = a.owner_id
  WHERE l.code = p_code
    AND l.art = 'loesungen'
    AND l.abgeschaltet_am IS NULL
    AND p_code ~ '^[0-9a-f]{48}$'
    AND o.role IN ('teacher', 'department_admin', 'admin')
    AND b.role IN ('teacher', 'department_admin', 'admin')
    AND public.link_loesungen_moeglich(a)
    AND (
      l.owner_id = a.owner_id
      OR (
        l.freigabe_id IS NOT NULL
        AND EXISTS (SELECT 1 FROM regal_freigaben f WHERE f.id = l.freigabe_id AND f.ablauf_id = a.id)
        AND public.regal_darf_sehen_fuer(l.freigabe_id, l.owner_id)
      )
    )
$$;

-- ── 6. Super-Admin: Übersicht mit Art ─────────────────────────────────────

DROP FUNCTION IF EXISTS public.link_admin_liste(integer, integer);
CREATE FUNCTION public.link_admin_liste(p_limit integer, p_offset integer)
RETURNS TABLE (
  link_id        uuid,
  titel          text,
  werkzeug       text,
  besitzer_name  text,
  link_von_name  text,
  aus_regal      boolean,
  art            text,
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
           coalesce(nullif(btrim(pb.display_name), ''), 'Lehrkraft'),
           coalesce(nullif(btrim(pl.display_name), ''), 'Lehrkraft'),
           (l.owner_id <> a.owner_id),
           l.art,
           l.erzeugt_am, l.aufrufe, l.letzter_aufruf,
           count(*) OVER ()
    FROM werkzeug_links l
    JOIN werkzeug_ablaeufe a ON a.id = l.ablauf_id
    JOIN profiles pb ON pb.id = a.owner_id
    JOIN profiles pl ON pl.id = l.owner_id
    WHERE l.abgeschaltet_am IS NULL
    ORDER BY l.erzeugt_am DESC, l.id
    LIMIT least(greatest(coalesce(p_limit, 50), 1), 100)
    OFFSET greatest(coalesce(p_offset, 0), 0);
END;
$$;

-- ── 7. Regal-Liste: „mein Link“ nur Azubis, dazu „mein Lösungslink“ ────────

DROP FUNCTION IF EXISTS public.regal_liste(text, uuid, text, text, integer, integer, text, boolean);
CREATE FUNCTION public.regal_liste(
  p_suche    text,
  p_fach     uuid,
  p_werkzeug text,
  p_sort     text,
  p_limit    integer,
  p_offset   integer,
  p_von      text DEFAULT 'alle',
  p_nur_mein_link boolean DEFAULT false
)
RETURNS TABLE (
  freigabe_id      uuid,
  titel            text,
  werkzeug         text,
  format           text,
  fach_id          uuid,
  fach_name        text,
  notiz            text,
  besitzer_name    text,
  von_mir          boolean,
  mit_mir_geteilt  boolean,
  hat_datei        boolean,
  anpassbar        boolean,
  geladen          bigint,
  geteilt_am       timestamptz,
  link_moeglich    boolean,
  mein_link        boolean,
  mein_loesungslink boolean,
  gesamt           bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
      f.geteilt_am AS am,
      -- PROJ-150: Link für Azubis geht bei der Interaktiven Seite mit HTML-Datei
      (a.ergebnis->>'format' = 'seite' AND lower(coalesce(a.ergebnis->>'dateiname', '')) LIKE '%.html') AS lm,
      EXISTS (
        SELECT 1 FROM werkzeug_links l
        WHERE l.ablauf_id = a.id AND l.owner_id = auth.uid() AND l.art = 'azubis' AND l.abgeschaltet_am IS NULL
          AND (a.owner_id = auth.uid() OR l.freigabe_id = f.id)
      ) AS ml,
      -- PROJ-151: eigener Lösungslink
      EXISTS (
        SELECT 1 FROM werkzeug_links l
        WHERE l.ablauf_id = a.id AND l.owner_id = auth.uid() AND l.art = 'loesungen' AND l.abgeschaltet_am IS NULL
          AND (a.owner_id = auth.uid() OR l.freigabe_id = f.id)
      ) AS mll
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
         sv.datei, sv.anp, sv.anzahl, sv.am, sv.lm, sv.ml, sv.mll, count(*) OVER ()
  FROM sichtbar sv
  WHERE NOT coalesce(p_nur_mein_link, false) OR sv.ml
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
$$;

-- ── 8. Rechte ──────────────────────────────────────────────────────────────

REVOKE ALL ON FUNCTION public.link_art_pruefen(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.link_loesungen_moeglich(public.werkzeug_ablaeufe) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.regal_link_material(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.link_lesen(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_erzeugen(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_abschalten(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regal_link_lesen(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regal_link_erzeugen(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regal_link_abschalten(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_admin_liste(integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regal_liste(text, uuid, text, text, integer, integer, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_nachschlagen(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.loesungslink_nachschlagen(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.link_lesen(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_erzeugen(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_abschalten(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regal_link_lesen(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regal_link_erzeugen(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regal_link_abschalten(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_admin_liste(integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regal_liste(text, uuid, text, text, integer, integer, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_nachschlagen(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.loesungslink_nachschlagen(text) TO service_role;

NOTIFY pgrst, 'reload schema';
