-- PROJ-150: „Für Azubis (Link)“ auch für Materialien aus dem Regal.
--
-- Der Azubi-Link aus PROJ-67 wird erweitert, kein zweites System:
--  • Ein Link gehört künftig zu Material UND Ersteller. Höchstens ein aktiver
--    Link je Material und Ersteller (bisher: je Material).
--  • Ersteller = Besitzerin des Materials → „eigener Link“ (wie bisher, hängt
--    nicht am Regal). Ersteller = andere Lehrkraft → „Regal-Link“: hängt an
--    genau einer Regal-Freigabe (freigabe_id) und lebt nur, solange die
--    Erstellerin das Material im Regal sieht.
--  • Die Regal-Regel bleibt EINE Stelle. Sie ist jetzt zusätzlich „für Person X“
--    abfragbar (regal_darf_sehen_fuer), weil die öffentliche Seite keine
--    angemeldete Person hat. regal_darf_sehen ruft sie mit „ich“ auf und
--    verhält sich unverändert.
--  • Zwei Sicherungen: (1) link_nachschlagen prüft bei jedem Aufruf neu.
--    (2) Ein Abgleich schaltet Regal-Links ENDGÜLTIG ab, sobald die Sichtbarkeit
--    wegfällt (Freigabe gelöscht/entnommen, Stufe/Bereiche/Personen geändert,
--    Fächer/Bereich/Rolle einer Lehrkraft geändert). Der Abgleich läuft am Ende
--    der Transaktion (aufgeschobene Auslöser), damit ein Umbau der Freigabe in
--    mehreren Schritten (löschen + neu einfügen) niemanden fälschlich abschaltet.
--
-- Rückweg: 20261207b_proj150_regal_links_down.sql

-- ── 1. Tabelle erweitern ──────────────────────────────────────────────────

ALTER TABLE public.werkzeug_links
  ADD COLUMN IF NOT EXISTS freigabe_id uuid REFERENCES public.regal_freigaben(id) ON DELETE SET NULL;

DROP INDEX IF EXISTS public.werkzeug_links_ein_aktiver_idx;
CREATE UNIQUE INDEX IF NOT EXISTS werkzeug_links_ein_aktiver_je_person_idx
  ON public.werkzeug_links (ablauf_id, owner_id) WHERE abgeschaltet_am IS NULL;
CREATE INDEX IF NOT EXISTS werkzeug_links_freigabe_idx
  ON public.werkzeug_links (freigabe_id) WHERE freigabe_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS werkzeug_links_ablauf_idx ON public.werkzeug_links (ablauf_id);

-- ── 2. Regal-Regel „für Person X“ ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.regal_in_bereich_fuer(p_department_id uuid, p_person uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
           SELECT 1 FROM teacher_subject_assignments
           WHERE teacher_id = p_person AND department_id = p_department_id
         )
      OR EXISTS (
           SELECT 1 FROM profiles
           WHERE id = p_person
             AND role IN ('teacher', 'department_admin', 'admin')
             AND department_id = p_department_id
         )
$$;

CREATE OR REPLACE FUNCTION public.regal_in_bereich(p_department_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.regal_in_bereich_fuer(p_department_id, auth.uid())
$$;

-- Die EINE Sichtbarkeitsregel, für eine bestimmte Person
CREATE OR REPLACE FUNCTION public.regal_darf_sehen_fuer(p_freigabe_id uuid, p_person uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p_person IS NOT NULL
    AND EXISTS (SELECT 1 FROM profiles WHERE id = p_person AND role IN ('teacher', 'department_admin', 'admin'))
    AND EXISTS (
      SELECT 1
      FROM regal_freigaben f
      JOIN profiles o ON o.id = f.owner_id
      WHERE f.id = p_freigabe_id
        AND f.entnommen_am IS NULL
        AND o.role IN ('teacher', 'department_admin', 'admin')
        AND (
          f.owner_id = p_person
          OR f.stufe = 'alle'
          OR (f.stufe = 'fachbereich' AND EXISTS (
                SELECT 1 FROM regal_freigabe_bereiche b
                WHERE b.freigabe_id = f.id AND public.regal_in_bereich_fuer(b.department_id, p_person)))
          OR (f.stufe = 'ausgewaehlte' AND EXISTS (
                SELECT 1 FROM regal_freigabe_personen p
                WHERE p.freigabe_id = f.id AND p.teacher_id = p_person))
        )
    )
$$;

-- Unverändertes Verhalten für die angemeldete Person
CREATE OR REPLACE FUNCTION public.regal_darf_sehen(p_freigabe_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.has_teacher_role() AND public.regal_darf_sehen_fuer(p_freigabe_id, auth.uid())
$$;

-- ── 3. Abgleich: Regal-Links ohne Sichtbarkeit endgültig abschalten ───────
-- Leere Angabe = keine Einschränkung. p_person trifft Erstellerin ODER Besitzerin.

CREATE OR REPLACE FUNCTION public.werkzeug_links_regal_abgleich(p_freigabe_id uuid, p_person uuid)
RETURNS void
LANGUAGE sql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE werkzeug_links l
     SET abgeschaltet_am = now()
    FROM werkzeug_ablaeufe a
   WHERE a.id = l.ablauf_id
     AND l.abgeschaltet_am IS NULL
     AND l.owner_id <> a.owner_id
     AND (p_freigabe_id IS NULL OR l.freigabe_id = p_freigabe_id)
     AND (p_person IS NULL OR l.owner_id = p_person OR a.owner_id = p_person)
     AND (
       l.freigabe_id IS NULL
       OR NOT EXISTS (SELECT 1 FROM regal_freigaben f WHERE f.id = l.freigabe_id AND f.ablauf_id = l.ablauf_id)
       OR NOT public.regal_darf_sehen_fuer(l.freigabe_id, l.owner_id)
     )
$$;

-- Freigabe wird gelöscht („Nur ich“, Material gelöscht, wieder zugelassen):
-- sofort abschalten, bevor die Verknüpfung auf leer fällt
CREATE OR REPLACE FUNCTION public.werkzeug_links_freigabe_weg()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE werkzeug_links
     SET abgeschaltet_am = now()
   WHERE freigabe_id = OLD.id AND abgeschaltet_am IS NULL;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS werkzeug_links_freigabe_weg ON public.regal_freigaben;
CREATE TRIGGER werkzeug_links_freigabe_weg
  BEFORE DELETE ON public.regal_freigaben
  FOR EACH ROW EXECUTE FUNCTION public.werkzeug_links_freigabe_weg();

-- Aufgeschobene Abgleiche (laufen am Ende der Transaktion)
CREATE OR REPLACE FUNCTION public.werkzeug_links_abgleich_freigabe()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_TABLE_NAME = 'regal_freigaben' THEN
    PERFORM public.werkzeug_links_regal_abgleich(NEW.id, NULL);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.werkzeug_links_regal_abgleich(OLD.freigabe_id, NULL);
  ELSE
    PERFORM public.werkzeug_links_regal_abgleich(NEW.freigabe_id, NULL);
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.werkzeug_links_abgleich_person()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_TABLE_NAME = 'profiles' THEN
    PERFORM public.werkzeug_links_regal_abgleich(NULL, NEW.id);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.werkzeug_links_regal_abgleich(NULL, OLD.teacher_id);
  ELSE
    PERFORM public.werkzeug_links_regal_abgleich(NULL, NEW.teacher_id);
    IF TG_OP = 'UPDATE' AND OLD.teacher_id IS DISTINCT FROM NEW.teacher_id THEN
      PERFORM public.werkzeug_links_regal_abgleich(NULL, OLD.teacher_id);
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.regal_freigaben;
CREATE CONSTRAINT TRIGGER werkzeug_links_abgleich
  AFTER UPDATE ON public.regal_freigaben
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION public.werkzeug_links_abgleich_freigabe();

DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.regal_freigabe_bereiche;
CREATE CONSTRAINT TRIGGER werkzeug_links_abgleich
  AFTER INSERT OR UPDATE OR DELETE ON public.regal_freigabe_bereiche
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION public.werkzeug_links_abgleich_freigabe();

DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.regal_freigabe_personen;
CREATE CONSTRAINT TRIGGER werkzeug_links_abgleich
  AFTER INSERT OR UPDATE OR DELETE ON public.regal_freigabe_personen
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION public.werkzeug_links_abgleich_freigabe();

DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.teacher_subject_assignments;
CREATE CONSTRAINT TRIGGER werkzeug_links_abgleich
  AFTER INSERT OR UPDATE OR DELETE ON public.teacher_subject_assignments
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION public.werkzeug_links_abgleich_person();

DROP TRIGGER IF EXISTS werkzeug_links_abgleich ON public.profiles;
CREATE CONSTRAINT TRIGGER werkzeug_links_abgleich
  AFTER UPDATE OF role, department_id ON public.profiles
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION public.werkzeug_links_abgleich_person();

-- Rollenentzug: wie bisher alle Links der Person, dazu alle fremden Links auf ihre Materialien
CREATE OR REPLACE FUNCTION public.werkzeug_links_rollenentzug()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE werkzeug_links
     SET abgeschaltet_am = now()
   WHERE abgeschaltet_am IS NULL
     AND (owner_id = NEW.id
          OR ablauf_id IN (SELECT id FROM werkzeug_ablaeufe WHERE owner_id = NEW.id));
  RETURN NEW;
END;
$$;

-- ── 4. Eigene Links (PROJ-67): nur der Eindeutigkeits-Index ändert sich ───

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
    RAISE EXCEPTION 'Einen Link für Azubis gibt es nur bei der Interaktiven Seite.' USING ERRCODE = 'P0001';
  END IF;

  -- 48 Hexzeichen aus zwei Zufalls-UUIDs (über 180 Bit Zufall)
  v_code := left(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 48);

  INSERT INTO werkzeug_links (code, ablauf_id, owner_id)
  VALUES (v_code, p_ablauf_id, v_uid)
  ON CONFLICT (ablauf_id, owner_id) WHERE abgeschaltet_am IS NULL DO NOTHING;

  RETURN public.link_lesen(p_ablauf_id);
END;
$$;

-- Wie viele aktive Links von Kolleginnen und Kollegen hat ein eigenes Material? (nur die Zahl, E2)
CREATE OR REPLACE FUNCTION public.link_fremde_anzahl(p_ablauf_id uuid)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE WHEN auth.uid() IS NULL OR NOT public.has_teacher_role() THEN 0 ELSE (
    SELECT count(*)::integer
    FROM werkzeug_links l
    JOIN werkzeug_ablaeufe a ON a.id = l.ablauf_id
    WHERE l.ablauf_id = p_ablauf_id
      AND a.owner_id = auth.uid()
      AND l.owner_id <> auth.uid()
      AND l.abgeschaltet_am IS NULL
  ) END
$$;

-- ── 5. Links aus dem Regal (angesprochen über die Freigabe) ───────────────

-- Gemeinsame Prüfung: sichtbar, fertig. Gibt das Material zurück.
CREATE OR REPLACE FUNCTION public.regal_link_material(p_freigabe_id uuid)
RETURNS TABLE (ablauf_id uuid, besitzer uuid, ist_seite boolean)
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
           (a.ergebnis->>'format' = 'seite' AND lower(coalesce(a.ergebnis->>'dateiname', '')) LIKE '%.html')
    FROM regal_freigaben f
    JOIN werkzeug_ablaeufe a ON a.id = f.ablauf_id
    WHERE f.id = p_freigabe_id AND a.status = 'fertig' AND a.ergebnis IS NOT NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dieses Material ist nicht mehr im Regal.' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

-- Eigener aktiver Link zu einem Regal-Eintrag. Bei eigenem Material = der eigene Link (PROJ-67).
-- Antwort: { eigen, link | null }
CREATE OR REPLACE FUNCTION public.regal_link_lesen(p_freigabe_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  m record;
  l werkzeug_links%ROWTYPE;
BEGIN
  SELECT * INTO m FROM public.regal_link_material(p_freigabe_id);
  IF m.besitzer = auth.uid() THEN
    RETURN jsonb_build_object('eigen', true, 'link', public.link_lesen(m.ablauf_id));
  END IF;
  SELECT * INTO l FROM werkzeug_links
   WHERE ablauf_id = m.ablauf_id AND owner_id = auth.uid()
     AND freigabe_id = p_freigabe_id AND abgeschaltet_am IS NULL;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('eigen', false, 'link', NULL);
  END IF;
  RETURN jsonb_build_object('eigen', false, 'link', jsonb_build_object(
    'code', l.code, 'erzeugtAm', l.erzeugt_am, 'aufrufe', l.aufrufe, 'letzterAufruf', l.letzter_aufruf));
END;
$$;

CREATE OR REPLACE FUNCTION public.regal_link_erzeugen(p_freigabe_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  m record;
  v_code text;
BEGIN
  SELECT * INTO m FROM public.regal_link_material(p_freigabe_id);
  IF NOT m.ist_seite THEN
    RAISE EXCEPTION 'Einen Link für Azubis gibt es nur bei der Interaktiven Seite.' USING ERRCODE = 'P0001';
  END IF;
  IF m.besitzer = auth.uid() THEN
    RETURN jsonb_build_object('eigen', true, 'link', public.link_erzeugen(m.ablauf_id));
  END IF;

  -- Ein noch aktiver Link derselben Person zu einer früheren Freigabe kann es nicht geben
  -- (die Löschung der Freigabe schaltet ihn ab); sicherheitshalber trotzdem abschalten.
  UPDATE werkzeug_links SET abgeschaltet_am = now()
   WHERE ablauf_id = m.ablauf_id AND owner_id = auth.uid() AND abgeschaltet_am IS NULL
     AND freigabe_id IS DISTINCT FROM p_freigabe_id;

  v_code := left(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 48);
  INSERT INTO werkzeug_links (code, ablauf_id, owner_id, freigabe_id)
  VALUES (v_code, m.ablauf_id, auth.uid(), p_freigabe_id)
  ON CONFLICT (ablauf_id, owner_id) WHERE abgeschaltet_am IS NULL DO NOTHING;

  RETURN public.regal_link_lesen(p_freigabe_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.regal_link_abschalten(p_freigabe_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ablauf uuid;
  v_besitzer uuid;
BEGIN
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
    PERFORM public.link_abschalten(v_ablauf);
    RETURN;
  END IF;
  UPDATE werkzeug_links
     SET abgeschaltet_am = now(), abgeschaltet_von = auth.uid()
   WHERE ablauf_id = v_ablauf AND owner_id = auth.uid() AND abgeschaltet_am IS NULL;
END;
$$;

-- ── 6. Öffentliche Auslieferung: bei jedem Aufruf neu prüfen ─────────────
-- owner_id in der Antwort = Besitzerin des MATERIALS (dort liegt die Datei).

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

-- ── 7. Super-Admin: Übersicht mit „Link von“ ──────────────────────────────

DROP FUNCTION IF EXISTS public.link_admin_liste(integer, integer);
CREATE FUNCTION public.link_admin_liste(p_limit integer, p_offset integer)
RETURNS TABLE (
  link_id        uuid,
  titel          text,
  werkzeug       text,
  besitzer_name  text,
  link_von_name  text,
  aus_regal      boolean,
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

-- ── 8. Regal-Liste: „mein Link“, „Link möglich“ und Filter ────────────────

DROP FUNCTION IF EXISTS public.regal_liste(text, uuid, text, text, integer, integer, text);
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
        WHERE l.ablauf_id = a.id AND l.owner_id = auth.uid() AND l.abgeschaltet_am IS NULL
          AND (a.owner_id = auth.uid() OR l.freigabe_id = f.id)
      ) AS ml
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
         sv.datei, sv.anp, sv.anzahl, sv.am, sv.lm, sv.ml, count(*) OVER ()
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

-- ── 9. Rechte ──────────────────────────────────────────────────────────────

REVOKE ALL ON FUNCTION public.regal_in_bereich_fuer(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.regal_darf_sehen_fuer(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.werkzeug_links_regal_abgleich(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.werkzeug_links_freigabe_weg() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.werkzeug_links_abgleich_freigabe() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.werkzeug_links_abgleich_person() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.werkzeug_links_rollenentzug() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.regal_link_material(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.regal_in_bereich(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regal_darf_sehen(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_erzeugen(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_fremde_anzahl(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regal_link_lesen(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regal_link_erzeugen(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regal_link_abschalten(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_admin_liste(integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.regal_liste(text, uuid, text, text, integer, integer, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_nachschlagen(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.regal_in_bereich(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regal_darf_sehen(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_erzeugen(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_fremde_anzahl(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regal_link_lesen(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regal_link_erzeugen(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regal_link_abschalten(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_admin_liste(integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regal_liste(text, uuid, text, text, integer, integer, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_nachschlagen(text) TO service_role;

-- PostgREST lädt das Schema neu (neue/geänderte Funktionen sofort sichtbar)
NOTIFY pgrst, 'reload schema';
