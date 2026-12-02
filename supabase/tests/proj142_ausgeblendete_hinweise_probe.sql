-- PROJ-142 Probe (Migration 20261203_proj142_ausgeblendete_hinweise muss angewendet sein).
-- Endet absichtlich mit dem Fehler „PROBE-ERGEBNIS“ und rollt dadurch alles zurück.
-- Nur die Zeilen unter „PROBE-ERGEBNIS“ zählen. Erwartete Werte stehen in Klammern.

CREATE FUNCTION pg_temp.als(u uuid) RETURNS void LANGUAGE sql AS $f$
  SELECT set_config('request.jwt.claim.sub', u::text, true), set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true)
$f$;

DO $probe$
DECLARE
  v_t1 uuid; v_t2 uuid; v_s uuid; v_n int; r text := '';
  v_k text := 'werkzeugkiste-ki-weg';
BEGIN
  SELECT id INTO v_t1 FROM profiles WHERE role = 'teacher' ORDER BY id LIMIT 1;
  SELECT id INTO v_t2 FROM profiles WHERE role IN ('teacher', 'department_admin', 'admin') AND id <> v_t1
    ORDER BY (role = 'admin') DESC, id LIMIT 1;
  SELECT id INTO v_s FROM profiles WHERE role = 'student' ORDER BY id LIMIT 1;
  r := r || format('Vorhanden: t1=%s t2=%s azubi=%s (alle t)' || E'\n', v_t1 IS NOT NULL, v_t2 IS NOT NULL, v_s IS NOT NULL);
  DELETE FROM ausgeblendete_hinweise WHERE owner_id IN (v_t1, v_t2, v_s);

  -- T1: eigene Zeile anlegen, doppelt anlegen ist harmlos
  PERFORM pg_temp.als(v_t1); SET LOCAL ROLE authenticated;
  INSERT INTO ausgeblendete_hinweise (owner_id, schluessel) VALUES (v_t1, v_k);
  INSERT INTO ausgeblendete_hinweise (owner_id, schluessel) VALUES (v_t1, v_k)
    ON CONFLICT (owner_id, schluessel) DO NOTHING;
  SELECT count(*) INTO v_n FROM ausgeblendete_hinweise WHERE owner_id = v_t1;
  r := r || format('T1 eigene Zeilen=%s (1)' || E'\n', v_n);

  -- T2: fremde Zeile anlegen
  BEGIN
    INSERT INTO ausgeblendete_hinweise (owner_id, schluessel) VALUES (v_t2, v_k);
    r := r || 'T2 FAIL: fremde Zeile angelegt' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T2 ok: %s (RLS)' || E'\n', SQLERRM); END;

  -- T3: Ändern ist nicht vorgesehen
  BEGIN
    UPDATE ausgeblendete_hinweise SET ausgeblendet_am = now() WHERE owner_id = v_t1;
    r := r || 'T3 FAIL: Ändern erlaubt' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T3 ok: %s (permission denied)' || E'\n', SQLERRM); END;
  RESET ROLE;

  -- T4: zweites Konto (wenn möglich Super-Admin) sieht und löscht sie nicht
  PERFORM pg_temp.als(v_t2); SET LOCAL ROLE authenticated;
  SELECT count(*) INTO v_n FROM ausgeblendete_hinweise WHERE owner_id = v_t1;
  r := r || format('T4 fremde sichtbar=%s (0)' || E'\n', v_n);
  DELETE FROM ausgeblendete_hinweise WHERE owner_id = v_t1;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  r := r || format('T4 fremde gelöscht=%s (0)' || E'\n', v_n);
  INSERT INTO ausgeblendete_hinweise (owner_id, schluessel) VALUES (v_t2, v_k);
  r := r || 'T4 zweites Konto darf eigene anlegen (ok)' || E'\n';
  RESET ROLE;

  -- T5: Azubi
  PERFORM pg_temp.als(v_s); SET LOCAL ROLE authenticated;
  SELECT count(*) INTO v_n FROM ausgeblendete_hinweise;
  r := r || format('T5 Azubi sieht=%s (0)' || E'\n', v_n);
  BEGIN
    INSERT INTO ausgeblendete_hinweise (owner_id, schluessel) VALUES (v_s, v_k);
    r := r || 'T5 FAIL: Azubi schreibt' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T5 ok: %s (RLS)' || E'\n', SQLERRM); END;
  RESET ROLE;

  -- T6: anon
  SET LOCAL ROLE anon;
  BEGIN
    SELECT count(*) INTO v_n FROM ausgeblendete_hinweise;
    r := r || 'T6 FAIL: anon liest' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T6 ok: %s (permission denied)' || E'\n', SQLERRM); END;
  RESET ROLE;

  -- T7: eigene Zeile löschen (wieder einblenden)
  PERFORM pg_temp.als(v_t1); SET LOCAL ROLE authenticated;
  DELETE FROM ausgeblendete_hinweise WHERE owner_id = v_t1 AND schluessel = v_k;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  r := r || format('T7 eigene gelöscht=%s (1)' || E'\n', v_n);
  RESET ROLE;

  RAISE EXCEPTION E'PROBE-ERGEBNIS\n%', r;
END
$probe$;
