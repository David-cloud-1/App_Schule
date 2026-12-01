-- PROJ-140 Probe (Migration 20261201_proj140_erste_schritte muss angewendet sein).
-- Endet absichtlich mit dem Fehler „PROBE-ERGEBNIS“ und rollt dadurch alles zurück.
-- Nur die Zeilen unter „PROBE-ERGEBNIS“ zählen. Erwartete Werte stehen in Klammern.

CREATE FUNCTION pg_temp.als(u uuid) RETURNS void LANGUAGE sql AS $f$
  SELECT set_config('request.jwt.claim.sub', u::text, true), set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true)
$f$;

DO $probe$
DECLARE
  v_t1 uuid; v_t2 uuid; v_s uuid; v_n int; v_a uuid;
  v_alt timestamptz := '2026-01-01 10:00+00'; v_zeit timestamptz; v_aus timestamptz; r text := '';
BEGIN
  SELECT id INTO v_t1 FROM profiles WHERE role = 'teacher' ORDER BY id LIMIT 1;
  SELECT id INTO v_t2 FROM profiles WHERE role IN ('teacher', 'department_admin', 'admin') AND id <> v_t1
    ORDER BY (role = 'admin') DESC, id LIMIT 1;
  SELECT id INTO v_s FROM profiles WHERE role = 'student' ORDER BY id LIMIT 1;
  r := r || format('Vorhanden: t1=%s t2=%s azubi=%s (alle t)' || E'\n', v_t1 IS NOT NULL, v_t2 IS NOT NULL, v_s IS NOT NULL);
  DELETE FROM erste_schritte WHERE owner_id IN (v_t1, v_t2, v_s);

  -- T1: eigene Zeile anlegen; ein erreichter Schritt lässt sich nicht leeren oder verschieben
  PERFORM pg_temp.als(v_t1); SET LOCAL ROLE authenticated;
  INSERT INTO erste_schritte (owner_id, fragen_am, ausgeblendet_am) VALUES (v_t1, v_alt, v_alt);
  UPDATE erste_schritte SET fragen_am = NULL, ausgeblendet_am = NULL WHERE owner_id = v_t1;
  SELECT fragen_am, ausgeblendet_am INTO v_zeit, v_aus FROM erste_schritte WHERE owner_id = v_t1;
  r := r || format('T1 bleibt=%s eingeblendet=%s (t, t)' || E'\n', v_zeit = v_alt, v_aus IS NULL);
  INSERT INTO erste_schritte (owner_id, fragen_am, material_am) VALUES (v_t1, now(), now())
    ON CONFLICT (owner_id) DO UPDATE SET fragen_am = EXCLUDED.fragen_am, material_am = EXCLUDED.material_am;
  SELECT count(*) INTO v_n FROM erste_schritte WHERE owner_id = v_t1 AND fragen_am = v_alt AND material_am IS NOT NULL;
  r := r || format('T2 erster Zeitpunkt gilt, neuer Schritt kommt dazu=%s (1)' || E'\n', v_n);

  -- T3: fremde Zeile
  BEGIN
    INSERT INTO erste_schritte (owner_id) VALUES (v_t2);
    r := r || 'T3 FAIL: fremde Zeile angelegt' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T3 ok: %s (RLS)' || E'\n', SQLERRM); END;
  BEGIN
    DELETE FROM erste_schritte WHERE owner_id = v_t1;
    r := r || 'T4 FAIL: Löschen erlaubt' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T4 ok: %s (permission denied)' || E'\n', SQLERRM); END;
  RESET ROLE;

  -- T5: zweites Konto (wenn möglich Super-Admin) sieht und ändert sie nicht
  PERFORM pg_temp.als(v_t2); SET LOCAL ROLE authenticated;
  SELECT count(*) INTO v_n FROM erste_schritte WHERE owner_id = v_t1;
  r := r || format('T5 fremde sichtbar=%s (0)' || E'\n', v_n);
  UPDATE erste_schritte SET ausgeblendet_am = now() WHERE owner_id = v_t1;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  r := r || format('T5 fremde geändert=%s (0)' || E'\n', v_n);
  RESET ROLE;

  -- T6: Azubi
  PERFORM pg_temp.als(v_s); SET LOCAL ROLE authenticated;
  SELECT count(*) INTO v_n FROM erste_schritte;
  r := r || format('T6 Azubi sieht=%s (0)' || E'\n', v_n);
  BEGIN
    INSERT INTO erste_schritte (owner_id) VALUES (v_s);
    r := r || 'T6 FAIL: Azubi schreibt' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T6 ok: %s (RLS)' || E'\n', SQLERRM); END;
  RESET ROLE;

  -- T7: anon
  SET LOCAL ROLE anon;
  BEGIN
    SELECT count(*) INTO v_n FROM erste_schritte;
    r := r || 'T7 FAIL: anon liest' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T7 ok: %s (permission denied)' || E'\n', SQLERRM); END;
  RESET ROLE;

  -- T8: „zuletzt bearbeitet“. Der Testwert wird ohne den Trigger gesetzt.
  PERFORM set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claims', '', true);
  SELECT id INTO v_a FROM graded_assessments ORDER BY created_at DESC LIMIT 1;
  r := r || format('T8 Nachweis vorhanden=%s (t)' || E'\n', v_a IS NOT NULL);
  ALTER TABLE graded_assessments DISABLE TRIGGER graded_assessments_touch;
  UPDATE graded_assessments SET last_edited_at = v_alt WHERE id = v_a;
  ALTER TABLE graded_assessments ENABLE TRIGGER graded_assessments_touch;

  UPDATE graded_assessments SET creator_viewed_at = now(), group_join_counter = group_join_counter + 1 WHERE id = v_a;
  SELECT last_edited_at INTO v_zeit FROM graded_assessments WHERE id = v_a;
  r := r || format('T8 Ansehen/Beitritt ändert nichts=%s (t)' || E'\n', v_zeit = v_alt);
  UPDATE graded_assessments SET last_edited_at = now() WHERE id = v_a;
  SELECT last_edited_at INTO v_zeit FROM graded_assessments WHERE id = v_a;
  r := r || format('T8 von Hand setzen geht nicht=%s (t)' || E'\n', v_zeit = v_alt);
  UPDATE graded_assessments SET title = left(title, 90) || ' (Probe)' WHERE id = v_a;
  SELECT last_edited_at INTO v_zeit FROM graded_assessments WHERE id = v_a;
  r := r || format('T8 Bearbeiten zählt=%s (t)' || E'\n', v_zeit > v_alt);
  SELECT count(*) INTO v_n FROM graded_assessments WHERE last_edited_at IS NULL;
  r := r || format('T9 ohne Zeitpunkt=%s (0)' || E'\n', v_n);

  RAISE EXCEPTION E'PROBE-ERGEBNIS\n%', r;
END
$probe$;
