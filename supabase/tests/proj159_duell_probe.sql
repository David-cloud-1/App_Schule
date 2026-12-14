-- Probe zu 20261215_proj159_duell.sql – NACH der Migration im SQL-Editor ausführen.
-- Sie ändert nichts dauerhaft und endet ABSICHTLICH mit einem Fehler „PROBE-ERGEBNIS“.
-- Nur der Text hinter „PROBE-ERGEBNIS“ zählt.
DO $$
DECLARE
  rls_duels boolean;
  rls_plays boolean;
  richtlinien int;
  anon_liest boolean;
  auth_liest boolean;
  auth_schreibt boolean;
  auth_rechnet_ab boolean;
  service_rechnet_ab boolean;
  paar_sperre boolean;
  selbst_sperre boolean := false;
BEGIN
  SELECT relrowsecurity INTO rls_duels FROM pg_class WHERE oid = 'public.duels'::regclass;
  SELECT relrowsecurity INTO rls_plays FROM pg_class WHERE oid = 'public.duel_plays'::regclass;
  SELECT count(*) INTO richtlinien FROM pg_policies WHERE tablename IN ('duels', 'duel_plays');
  SELECT has_table_privilege('anon', 'public.duels', 'SELECT') OR has_table_privilege('anon', 'public.duel_plays', 'SELECT') INTO anon_liest;
  SELECT has_table_privilege('authenticated', 'public.duels', 'SELECT') OR has_table_privilege('authenticated', 'public.duel_plays', 'SELECT') INTO auth_liest;
  SELECT has_table_privilege('authenticated', 'public.duels', 'INSERT') OR has_table_privilege('authenticated', 'public.duel_plays', 'UPDATE') INTO auth_schreibt;
  SELECT has_function_privilege('authenticated', 'public.duel_settle(uuid,text,jsonb)', 'EXECUTE') INTO auth_rechnet_ab;
  SELECT has_function_privilege('service_role', 'public.duel_settle(uuid,text,jsonb)', 'EXECUTE') INTO service_rechnet_ab;
  SELECT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'uq_duels_open_pair') INTO paar_sperre;

  BEGIN
    INSERT INTO public.duels (department_id, challenger_id, opponent_id, invite_code, questions)
    SELECT p.department_id, p.id, p.id, 'probeprobeprobeprobe', '[]'::jsonb
      FROM public.profiles p WHERE p.department_id IS NOT NULL LIMIT 1;
  EXCEPTION WHEN check_violation THEN selbst_sperre := true;
  END;

  RAISE EXCEPTION 'PROBE-ERGEBNIS: rls_duels=% (soll true), rls_plays=% (soll true), richtlinien=% (soll 0), anon_liest=% (soll false), angemeldet_liest=% (soll false), angemeldet_schreibt=% (soll false), angemeldet_rechnet_ab=% (soll false), service_rechnet_ab=% (soll true), paar_sperre=% (soll true), selbst_sperre=% (soll true)',
    rls_duels, rls_plays, richtlinien, anon_liest, auth_liest, auth_schreibt, auth_rechnet_ab, service_rechnet_ab, paar_sperre, selbst_sperre;
END $$;
