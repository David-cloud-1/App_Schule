-- PROJ-155 Probe: „Rückgängig“ nach dem Abschalten eines Links (link_wieder_an).
-- Im Supabase-SQL-Editor ausführen, NACHDEM supabase/migrations/20261214_proj155_link_wieder_an.sql
-- angewendet ist. Das Skript endet absichtlich mit einem Fehler („PROBE-ERGEBNIS“): Damit wird
-- alles zurückgerollt, es bleibt nichts in der Datenbank.
-- Jede Zeile nennt den Test und, in Klammern, was erwartet wird. Zeilen mit „FAIL“ sind Fehler.

CREATE FUNCTION pg_temp.als(u uuid) RETURNS void LANGUAGE sql AS $f$
  SELECT set_config('request.jwt.claim.sub', u::text, true), set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true)
$f$;

DO $probe$
DECLARE
  v_owner uuid; v_kollege uuid; v_azubi uuid; v_admin uuid;
  v_abl uuid; v_j jsonb; v_code text; v_code2 text; v_id uuid; v_n int; r text := '';
BEGIN
  SELECT id INTO v_owner FROM profiles WHERE role IN ('teacher', 'department_admin') ORDER BY id LIMIT 1;
  SELECT id INTO v_kollege FROM profiles WHERE role IN ('teacher', 'department_admin') AND id <> v_owner ORDER BY id LIMIT 1;
  SELECT id INTO v_azubi FROM profiles WHERE role = 'student' ORDER BY id LIMIT 1;
  SELECT id INTO v_admin FROM profiles WHERE role = 'admin' AND id <> v_owner LIMIT 1;
  r := r || format('Personen: owner=%s kollege=%s azubi=%s admin=%s (alle true)' || E'\n',
    v_owner IS NOT NULL, v_kollege IS NOT NULL, v_azubi IS NOT NULL, v_admin IS NOT NULL);

  INSERT INTO werkzeug_ablaeufe (owner_id, werkzeug, status, schritt, ergebnis, antwort)
  VALUES (v_owner, 'skript', 'fertig', 5, '{"titel":"Probe Seite","dateiname":"a.html","format":"seite"}'::jsonb, '{}'::jsonb)
  RETURNING id INTO v_abl;

  -- T1 Abschalten und sofort zurückholen: derselbe Code, Aufrufe bleiben
  RESET ROLE; PERFORM pg_temp.als(v_owner); SET LOCAL ROLE authenticated;
  v_code := link_erzeugen(v_abl, 'azubis')->>'code';
  RESET ROLE; UPDATE werkzeug_links SET aufrufe = 7 WHERE code = v_code;
  PERFORM pg_temp.als(v_owner); SET LOCAL ROLE authenticated;
  PERFORM link_abschalten(v_abl, 'azubis');
  r := r || format('T1a nach Abschalten kein aktiver Link: %s (true)' || E'\n', link_lesen(v_abl, 'azubis') IS NULL);
  v_j := link_wieder_an(v_abl, 'azubis', v_code);
  r := r || format('T1b wieder an, derselbe Code: %s (true), Aufrufe: %s (7)' || E'\n', v_j->>'code' = v_code, v_j->>'aufrufe');
  v_j := link_wieder_an(v_abl, 'azubis', v_code);
  r := r || format('T1c doppelt getippt, weiter derselbe: %s (true)' || E'\n', v_j->>'code' = v_code);

  -- T2 Lösungslink unabhängig vom Azubi-Link
  v_code2 := link_erzeugen(v_abl, 'loesungen')->>'code';
  PERFORM link_abschalten(v_abl, 'loesungen');
  BEGIN PERFORM link_wieder_an(v_abl, 'loesungen', v_code); r := r || 'T2a FAIL: Azubi-Code als Lösungslink zurückgeholt' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T2a ok, falsche Art abgelehnt: %s' || E'\n', SQLERRM); END;
  r := r || format('T2b Lösungslink wieder an: %s (true)' || E'\n', link_wieder_an(v_abl, 'loesungen', v_code2)->>'code' = v_code2);

  -- T3 Inzwischen neuer Link: der alte bleibt aus
  PERFORM link_abschalten(v_abl, 'azubis');
  v_code2 := link_erzeugen(v_abl, 'azubis')->>'code';
  BEGIN PERFORM link_wieder_an(v_abl, 'azubis', v_code); r := r || 'T3 FAIL: zwei aktive Links' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T3 ok, neuer Link aktiv, alter bleibt aus: %s' || E'\n', SQLERRM); END;
  RESET ROLE;
  SELECT count(*) INTO v_n FROM werkzeug_links WHERE ablauf_id = v_abl AND art = 'azubis' AND abgeschaltet_am IS NULL;
  r := r || format('T3b aktive Azubi-Links: %s (1)' || E'\n', v_n);

  -- T4 Nach mehr als 2 Minuten nicht mehr
  PERFORM pg_temp.als(v_owner); SET LOCAL ROLE authenticated;
  PERFORM link_abschalten(v_abl, 'azubis');
  RESET ROLE; UPDATE werkzeug_links SET abgeschaltet_am = now() - interval '3 minutes' WHERE code = v_code2;
  PERFORM pg_temp.als(v_owner); SET LOCAL ROLE authenticated;
  BEGIN PERFORM link_wieder_an(v_abl, 'azubis', v_code2); r := r || 'T4 FAIL: nach 3 Minuten zurückgeholt' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T4 ok, zu spät: %s' || E'\n', SQLERRM); END;

  -- T5 Vom Super-Admin abgeschaltet: nicht zurückholbar
  v_code := link_erzeugen(v_abl, 'azubis')->>'code';
  RESET ROLE; SELECT id INTO v_id FROM werkzeug_links WHERE code = v_code;
  PERFORM pg_temp.als(v_admin); SET LOCAL ROLE authenticated;
  PERFORM link_admin_abschalten(v_id);
  RESET ROLE; PERFORM pg_temp.als(v_owner); SET LOCAL ROLE authenticated;
  BEGIN PERFORM link_wieder_an(v_abl, 'azubis', v_code); r := r || 'T5 FAIL: Admin-Abschaltung zurückgeholt' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T5 ok, Admin-Abschaltung bleibt: %s' || E'\n', SQLERRM); END;

  -- T6 Fremde und Azubis
  v_code := link_erzeugen(v_abl, 'azubis')->>'code';
  PERFORM link_abschalten(v_abl, 'azubis');
  RESET ROLE; PERFORM pg_temp.als(v_kollege); SET LOCAL ROLE authenticated;
  BEGIN PERFORM link_wieder_an(v_abl, 'azubis', v_code); r := r || 'T6a FAIL: Kollege holt fremden Link zurück' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T6a ok, Kollege abgelehnt: %s' || E'\n', SQLERRM); END;
  RESET ROLE; PERFORM pg_temp.als(v_azubi); SET LOCAL ROLE authenticated;
  BEGIN PERFORM link_wieder_an(v_abl, 'azubis', v_code); r := r || 'T6b FAIL: Azubi holt Link zurück' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T6b ok, Azubi abgelehnt: %s' || E'\n', SQLERRM); END;
  RESET ROLE;
  SELECT count(*) INTO v_n FROM werkzeug_links WHERE ablauf_id = v_abl AND art = 'azubis' AND abgeschaltet_am IS NULL;
  r := r || format('T6c aktive Azubi-Links danach: %s (0)' || E'\n', v_n);

  -- T7 Ungültiger Code
  PERFORM pg_temp.als(v_owner); SET LOCAL ROLE authenticated;
  BEGIN PERFORM link_wieder_an(v_abl, 'azubis', 'kein-code'); r := r || 'T7 FAIL: ungültiger Code' || E'\n';
  EXCEPTION WHEN OTHERS THEN r := r || format('T7 ok, ungültiger Code: %s' || E'\n', SQLERRM); END;
  RESET ROLE;

  RAISE EXCEPTION E'PROBE-ERGEBNIS (alles zurückgerollt)\n%', r;
END;
$probe$;
