-- Probe zu 20261217_proj161_muenzbuchung.sql – NACH der Migration im SQL-Editor ausführen.
-- Sie ändert nichts dauerhaft und endet ABSICHTLICH mit einem Fehler „PROBE-ERGEBNIS“.
-- Nur der Text hinter „PROBE-ERGEBNIS“ zählt.
DO $$
DECLARE
  wer uuid;
  xp_vorher int;
  muenzen_vorher int;
  plus jsonb;
  minus jsonb;
  auth_darf boolean;
  anon_darf boolean;
  server_darf boolean;
BEGIN
  SELECT id, coalesce(total_xp, 0), coin_balance INTO wer, xp_vorher, muenzen_vorher
    FROM public.profiles LIMIT 1;

  plus  := public.book_round_reward(wer, 10, 7, 1, 1, current_date);
  minus := public.book_round_reward(wer, 0, -1000000, 1, 1, current_date);

  SELECT has_function_privilege('authenticated', 'public.book_round_reward(uuid,integer,integer,integer,integer,date)', 'EXECUTE') INTO auth_darf;
  SELECT has_function_privilege('anon', 'public.book_round_reward(uuid,integer,integer,integer,integer,date)', 'EXECUTE') INTO anon_darf;
  SELECT has_function_privilege('service_role', 'public.book_round_reward(uuid,integer,integer,integer,integer,date)', 'EXECUTE') INTO server_darf;

  RAISE EXCEPTION 'PROBE-ERGEBNIS: xp_addiert=% (soll true), muenzen_addiert=% (soll true), nie_negativ=% (soll true), angemeldet_darf=% (soll false), gast_darf=% (soll false), server_darf=% (soll true)',
    (plus->>'total_xp')::int = xp_vorher + 10,
    (plus->>'coin_balance')::int = muenzen_vorher + 7,
    (minus->>'coin_balance')::int = 0,
    auth_darf, anon_darf, server_darf;
END $$;
