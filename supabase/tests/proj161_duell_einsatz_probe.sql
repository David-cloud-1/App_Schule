-- Probe zu 20261218_proj161_duell_einsatz.sql – NACH der Migration im SQL-Editor ausführen.
-- Sie ändert nichts dauerhaft und endet ABSICHTLICH mit einem Fehler „PROBE-ERGEBNIS“
-- (dadurch wird alles zurückgenommen). Nur der Text hinter „PROBE-ERGEBNIS“ zählt.
DO $$
DECLARE
  a uuid; b uuid; dep uuid;
  a0 int; b0 int;
  d1 uuid := gen_random_uuid();  -- A setzt 25, B nimmt an und gewinnt
  d2 uuid := gen_random_uuid();  -- A setzt 10, B lehnt ab
  d3 uuid := gen_random_uuid();  -- A setzt 10, Runde nie fertig → gelöscht
  r_pay_a text; r_pay_b text; r_again text; r_poor text;
  ok_sieg boolean; ok_ablehnen boolean; ok_loeschen boolean; ok_arm boolean; ok_protokoll boolean;
  auth_darf boolean; anon_darf boolean; server_darf boolean; ledger_lesbar boolean;
BEGIN
  SELECT p.id, p.department_id INTO a, dep FROM public.profiles p WHERE p.role = 'student' AND p.department_id IS NOT NULL ORDER BY p.id LIMIT 1;
  SELECT p.id INTO b FROM public.profiles p WHERE p.role = 'student' AND p.department_id = dep AND p.id <> a ORDER BY p.id LIMIT 1;
  UPDATE public.profiles SET coin_balance = 100 WHERE id IN (a, b);
  a0 := 100; b0 := 100;

  -- 1. Sieg: B nimmt beide Einsätze
  INSERT INTO public.duels (id, department_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (d1, dep, a, b, 'probe161' || replace(d1::text, '-', ''), '[{},{},{},{},{}]', 25, 'direct');
  r_pay_a := public.duel_stake_pay(d1, a, 100, 2);
  INSERT INTO public.duel_plays (duel_id, user_id, role, finished_at, started_at, points) VALUES (d1, a, 'challenger', now(), now(), 100);
  UPDATE public.duels SET status = 'open', open_at = now(), deadline_at = now() + interval '1 day' WHERE id = d1;
  r_pay_b := public.duel_stake_pay(d1, b, 100, 2);
  r_again := public.duel_stake_pay(d1, b, 100, 2);
  INSERT INTO public.duel_plays (duel_id, user_id, role, finished_at, started_at, points) VALUES (d1, b, 'opponent', now(), now(), 300);
  PERFORM public.duel_settle(d1, 'played', '{"xp_per_correct":0,"coins_per_correct":0,"daily_limit":99,"pair_limit":99,"outcome":{}}');
  SELECT (SELECT coin_balance FROM public.profiles WHERE id = a) = a0 - 25
     AND (SELECT coin_balance FROM public.profiles WHERE id = b) = b0 + 25 INTO ok_sieg;

  -- 2. Ablehnen: A bekommt seine 10 zurück
  UPDATE public.profiles SET coin_balance = 100 WHERE id IN (a, b);
  INSERT INTO public.duels (id, department_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (d2, dep, a, b, 'probe161' || replace(d2::text, '-', ''), '[{},{},{},{},{}]', 10, 'direct');
  PERFORM public.duel_stake_pay(d2, a, 100, 2);
  INSERT INTO public.duel_plays (duel_id, user_id, role, finished_at, started_at, points) VALUES (d2, a, 'challenger', now(), now(), 100);
  INSERT INTO public.duel_plays (duel_id, user_id, role) VALUES (d2, b, 'opponent');
  UPDATE public.duels SET status = 'open', open_at = now(), deadline_at = now() + interval '1 day' WHERE id = d2;
  PERFORM public.duel_settle(d2, 'declined', '{"xp_per_correct":0,"coins_per_correct":0,"daily_limit":99,"pair_limit":99,"outcome":{}}');
  SELECT (SELECT coin_balance FROM public.profiles WHERE id = a) = 100
     AND (SELECT end_kind FROM public.duels WHERE id = d2) = 'declined' INTO ok_ablehnen;

  -- 3. Runde nie fertig → Server löscht → Erstattung
  INSERT INTO public.duels (id, department_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (d3, dep, a, NULL, 'probe161' || replace(d3::text, '-', ''), '[{},{},{},{},{}]', 10, 'link');
  PERFORM public.duel_stake_pay(d3, a, 100, 2);
  DELETE FROM public.duels WHERE id = d3;
  SELECT (SELECT coin_balance FROM public.profiles WHERE id = a) = 100 INTO ok_loeschen;

  -- 4. Zu wenige Münzen: nichts abgezogen
  UPDATE public.profiles SET coin_balance = 5 WHERE id = a;
  INSERT INTO public.duels (id, department_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (d3, dep, a, NULL, 'probe161x' || replace(d3::text, '-', ''), '[{},{},{},{},{}]', 10, 'link');
  r_poor := public.duel_stake_pay(d3, a, 100, 2);
  SELECT r_poor = 'too_poor' AND (SELECT coin_balance FROM public.profiles WHERE id = a) = 5 INTO ok_arm;

  -- 5. Protokoll: jedes beendete Duell geht auf 0 auf
  SELECT bool_and(s = 0) FROM (SELECT sum(amount) s FROM public.duel_coin_ledger WHERE duel_id IN (d1, d2, d3) GROUP BY duel_id) x INTO ok_protokoll;

  SELECT has_function_privilege('authenticated', 'public.duel_stake_pay(uuid,uuid,integer,integer,boolean)', 'EXECUTE') INTO auth_darf;
  SELECT has_function_privilege('anon', 'public.duel_stake_pay(uuid,uuid,integer,integer,boolean)', 'EXECUTE') INTO anon_darf;
  SELECT has_function_privilege('service_role', 'public.duel_stake_pay(uuid,uuid,integer,integer,boolean)', 'EXECUTE') INTO server_darf;
  SELECT has_table_privilege('authenticated', 'public.duel_coin_ledger', 'SELECT') INTO ledger_lesbar;

  RAISE EXCEPTION 'PROBE-ERGEBNIS: zahlen=% / % / % (soll paid / paid / already), sieg=% , ablehnen=% , loeschen_erstattet=% , zu_arm=% , protokoll_ausgeglichen=% (alle soll true), angemeldet_darf=% , gast_darf=% , protokoll_lesbar=% (soll false), server_darf=% (soll true)',
    r_pay_a, r_pay_b, r_again, ok_sieg, ok_ablehnen, ok_loeschen, ok_arm, ok_protokoll,
    auth_darf, anon_darf, ledger_lesbar, server_darf;
END $$;
