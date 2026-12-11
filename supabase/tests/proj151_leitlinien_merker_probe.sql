-- Probe zu 20261211_proj151_leitlinien_merker.sql – NACH der Migration im SQL-Editor ausführen.
-- Sie legt Testzeilen an und endet ABSICHTLICH mit einem Fehler „PROBE-ERGEBNIS“,
-- dadurch wird alles zurückgerollt. Nur der Text hinter „PROBE-ERGEBNIS“ zählt (alles „true“ = gut).
DO $$
DECLARE
  a uuid;
  b uuid;
  azubi uuid;
  n int;
  rls boolean;
  anon_darf boolean;
  anheften_idempotent boolean := false;
  loesen_raeumt_auf boolean := false;
  grenze_10 boolean := false;
  zuletzt_5 boolean := false;
  angeheftet_bleibt boolean := false;
  muster_ok boolean := false;
  b_sieht_nichts boolean := false;
  azubi_blockiert boolean := false;
BEGIN
  SELECT relrowsecurity INTO rls FROM pg_class WHERE oid = 'public.leitlinien_merker'::regclass;
  SELECT has_function_privilege('anon', 'public.leitlinie_anheften(text,boolean)', 'EXECUTE') INTO anon_darf;

  SELECT id INTO a FROM public.profiles WHERE role = 'teacher' ORDER BY id LIMIT 1;
  IF a IS NULL THEN SELECT id INTO a FROM public.profiles WHERE role IN ('department_admin', 'admin') ORDER BY id LIMIT 1; END IF;
  SELECT id INTO b FROM public.profiles WHERE role IN ('teacher', 'department_admin', 'admin') AND id <> a ORDER BY id LIMIT 1;
  SELECT id INTO azubi FROM public.profiles WHERE role = 'student' LIMIT 1;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  -- Anheften zweimal = eine Zeile; Lösen räumt die leere Zeile auf
  PERFORM public.leitlinie_anheften('probe-1', true);
  PERFORM public.leitlinie_anheften('probe-1', true);
  SELECT count(*) INTO n FROM public.leitlinien_merker WHERE owner_id = a AND leitlinie = 'probe-1' AND angeheftet_am IS NOT NULL;
  anheften_idempotent := (n = 1);
  PERFORM public.leitlinie_anheften('probe-1', false);
  SELECT count(*) INTO n FROM public.leitlinien_merker WHERE owner_id = a AND leitlinie = 'probe-1';
  loesen_raeumt_auf := (n = 0);

  -- Höchstens 10 angeheftet (LLM02), das erneute Anheften einer schon angehefteten bleibt erlaubt
  FOR i IN 1..10 LOOP PERFORM public.leitlinie_anheften('probe-p' || i, true); END LOOP;
  BEGIN
    PERFORM public.leitlinie_anheften('probe-p11', true);
  EXCEPTION WHEN SQLSTATE 'LLM02' THEN
    grenze_10 := true;
  END;
  PERFORM public.leitlinie_anheften('probe-p1', true);

  -- Zuletzt: nur die letzten 5, Angeheftetes bleibt dabei erhalten
  FOR i IN 1..7 LOOP PERFORM public.leitlinie_geoeffnet('probe-z' || i); END LOOP;
  SELECT count(*) INTO n FROM public.leitlinien_merker WHERE owner_id = a AND zuletzt_am IS NOT NULL;
  zuletzt_5 := (n = 5);
  PERFORM public.leitlinie_geoeffnet('probe-p1');
  SELECT count(*) INTO n FROM public.leitlinien_merker WHERE owner_id = a AND angeheftet_am IS NOT NULL;
  angeheftet_bleibt := (n = 10);

  -- schlechte Kennung wird abgelehnt
  BEGIN
    PERFORM public.leitlinie_geoeffnet('Schlecht Kennung');
  EXCEPTION WHEN SQLSTATE 'LLM01' THEN
    muster_ok := true;
  END;

  -- eine andere Lehrkraft sieht nichts davon
  IF b IS NOT NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
    SELECT count(*) INTO n FROM public.leitlinien_merker WHERE leitlinie LIKE 'probe-%';
    b_sieht_nichts := (n = 0);
  ELSE
    b_sieht_nichts := NULL;
  END IF;

  -- ein Azubi darf nichts anlegen
  IF azubi IS NOT NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', azubi, 'role', 'authenticated')::text, true);
    BEGIN
      PERFORM public.leitlinie_anheften('probe-azubi', true);
    EXCEPTION WHEN OTHERS THEN
      azubi_blockiert := true;
    END;
    IF NOT azubi_blockiert THEN
      SELECT count(*) INTO n FROM public.leitlinien_merker WHERE leitlinie = 'probe-azubi';
      azubi_blockiert := (n = 0);
    END IF;
  ELSE
    azubi_blockiert := NULL;
  END IF;

  RAISE EXCEPTION 'PROBE-ERGEBNIS rls=% anon_darf_anheften(soll false)=% anheften_idempotent=% loesen_raeumt_auf=% grenze_10=% zuletzt_5=% angeheftet_bleibt=% muster_ok=% b_sieht_nichts=% azubi_blockiert=%',
    rls, anon_darf, anheften_idempotent, loesen_raeumt_auf, grenze_10, zuletzt_5, angeheftet_bleibt, muster_ok, b_sieht_nichts, azubi_blockiert;
END $$;
