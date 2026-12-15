-- Probe zu 20261218_proj161_duell_einsatz.sql – NACH der Migration im SQL-Editor ausführen.
-- Sie ändert nichts dauerhaft und endet ABSICHTLICH mit einem Fehler „PROBE-ERGEBNIS“.
-- Nur der Text hinter „PROBE-ERGEBNIS“ zählt: jede Angabe muss „true“ sein.
DO $$
DECLARE
  a uuid; b uuid; c uuid;
  dep uuid; subj uuid;
  rules jsonb := '{"xp_per_correct":0,"coins_per_correct":0,"daily_limit":1000000,"pair_limit":1000000,
                   "outcome":{"win":{"xp":0,"coins":0},"draw":{"xp":0,"coins":0},"loss":{"xp":0,"coins":0},
                              "walkover":{"xp":0,"coins":0},"unclaimed":{"xp":0,"coins":0},"declined":{"xp":0,"coins":0}}}';
  q jsonb := '[{"question_id":"00000000-0000-0000-0000-000000000000"}]';
  d1 uuid; d2 uuid; d3 uuid; d4 uuid; d5 uuid; d6 uuid; d7 uuid; d8 uuid; d9 uuid;
  r jsonb; t text;
  ok jsonb := '{}'::jsonb;
  bal_a int; bal_b int; bal_c int;
BEGIN
  SELECT id, department_id INTO a, dep FROM public.profiles WHERE department_id IS NOT NULL ORDER BY id LIMIT 1;
  SELECT id INTO b FROM public.profiles WHERE department_id IS NOT NULL AND id <> a ORDER BY id LIMIT 1;
  SELECT id INTO c FROM public.profiles WHERE department_id IS NOT NULL AND id NOT IN (a, b) ORDER BY id LIMIT 1;
  SELECT id INTO subj FROM public.subjects ORDER BY id LIMIT 1;
  UPDATE public.profiles SET coin_balance = 100 WHERE id IN (a, b, c);

  -- ── 1. Sieg: Sieger bekommt beide Einsätze ──
  INSERT INTO public.duels (department_id, subject_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (dep, subj, a, b, 'probe161_d1_xxxxxxxx', q, 25, 'direct') RETURNING id INTO d1;
  INSERT INTO public.duel_plays (duel_id, user_id, role) VALUES (d1, a, 'challenger'), (d1, b, 'opponent');
  r := public.duel_stake_pay(d1, a, 100, 2);
  ok := ok || jsonb_build_object('h_zahlt', r->>'result' = 'paid' AND (r->>'coin_balance')::int = 75);
  r := public.duel_stake_pay(d1, b, 100, 2);
  ok := ok || jsonb_build_object('gegner_vor_offen_gesperrt', r->>'result' = 'expired');
  UPDATE public.duel_plays SET finished_at = now(), points = 300 WHERE duel_id = d1 AND user_id = a;
  UPDATE public.duels SET status = 'open', open_at = now(), deadline_at = now() + interval '1 day' WHERE id = d1;
  r := public.duel_stake_pay(d1, b, 100, 2);
  ok := ok || jsonb_build_object('g_zahlt', r->>'result' = 'paid' AND (r->>'coin_balance')::int = 75);
  r := public.duel_stake_pay(d1, b, 100, 2);
  ok := ok || jsonb_build_object('doppelt_harmlos', r->>'result' = 'already' AND (r->>'coin_balance')::int = 75);
  t := public.duel_decline(d1, b, rules);
  ok := ok || jsonb_build_object('ablehnen_nach_zahlen_gesperrt', t = 'already_paid');
  UPDATE public.duel_plays SET started_at = now(), finished_at = now(), points = 100 WHERE duel_id = d1 AND user_id = b;
  PERFORM public.duel_settle(d1, 'played', rules);
  SELECT coin_balance INTO bal_a FROM public.profiles WHERE id = a;
  SELECT coin_balance INTO bal_b FROM public.profiles WHERE id = b;
  ok := ok || jsonb_build_object('sieg_ausgezahlt', bal_a = 125 AND bal_b = 75);
  ok := ok || jsonb_build_object('sieg_zeilen',
    (SELECT stake_result = 'won' AND stake_payout = 50 FROM public.duel_plays WHERE duel_id = d1 AND user_id = a)
    AND (SELECT stake_result = 'lost' AND stake_payout = 0 FROM public.duel_plays WHERE duel_id = d1 AND user_id = b));
  ok := ok || jsonb_build_object('protokoll_summe_null', (SELECT sum(amount) FROM public.coin_ledger WHERE duel_id = d1) = 0);
  ok := ok || jsonb_build_object('zweite_abrechnung_nichts', public.duel_settle(d1, 'played', rules) = 'already'
    AND (SELECT coin_balance FROM public.profiles WHERE id = a) = 125);

  -- ── 2. Ablehnen: Herausforderer bekommt seinen Einsatz zurück ──
  INSERT INTO public.duels (department_id, subject_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (dep, subj, a, b, 'probe161_d2_xxxxxxxx', q, 10, 'direct') RETURNING id INTO d2;
  INSERT INTO public.duel_plays (duel_id, user_id, role) VALUES (d2, a, 'challenger'), (d2, b, 'opponent');
  PERFORM public.duel_stake_pay(d2, a, 100, 2);
  UPDATE public.duel_plays SET finished_at = now(), points = 200 WHERE duel_id = d2 AND user_id = a;
  UPDATE public.duels SET status = 'open', open_at = now(), deadline_at = now() + interval '1 day' WHERE id = d2;
  t := public.duel_decline(d2, a, rules);
  ok := ok || jsonb_build_object('herausforderer_lehnt_nicht_ab', t = 'not_allowed');
  t := public.duel_decline(d2, b, rules);
  ok := ok || jsonb_build_object('abgelehnt', t = 'declined'
    AND (SELECT status = 'finished' AND end_kind = 'declined' AND winner_id IS NULL FROM public.duels WHERE id = d2)
    AND (SELECT outcome = 'declined' FROM public.duel_plays WHERE duel_id = d2 AND user_id = a)
    AND (SELECT outcome = 'declined' FROM public.duel_plays WHERE duel_id = d2 AND user_id = b)
    AND (SELECT coin_balance FROM public.profiles WHERE id = a) = 125
    AND (SELECT stake_result = 'refunded' AND stake_payout = 10 FROM public.duel_plays WHERE duel_id = d2 AND user_id = a));

  -- ── 3. Ohne Einsatz: Zahlen und Ablehnen gibt es nicht ──
  INSERT INTO public.duels (department_id, subject_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (dep, subj, b, a, 'probe161_d3_xxxxxxxx', q, 0, 'direct') RETURNING id INTO d3;
  ok := ok || jsonb_build_object('einsatz_null',
    public.duel_stake_pay(d3, b, 100, 2)->>'result' = 'no_stake' AND public.duel_decline(d3, a, rules) = 'no_stake');
  DELETE FROM public.duels WHERE id = d3;

  -- ── 4. Höchstens 100 festgehalten; Verwerfen erstattet ──
  UPDATE public.profiles SET coin_balance = 500 WHERE id = a;
  INSERT INTO public.duels (department_id, subject_id, challenger_id, invite_code, questions, stake, match_kind)
  VALUES (dep, subj, a, 'probe161_d4_xxxxxxxx', q, 50, 'link') RETURNING id INTO d4;
  INSERT INTO public.duels (department_id, subject_id, challenger_id, invite_code, questions, stake, match_kind)
  VALUES (dep, subj, a, 'probe161_d5_xxxxxxxx', q, 50, 'link') RETURNING id INTO d5;
  INSERT INTO public.duels (department_id, subject_id, challenger_id, invite_code, questions, stake, match_kind)
  VALUES (dep, subj, a, 'probe161_d6_xxxxxxxx', q, 10, 'link') RETURNING id INTO d6;
  INSERT INTO public.duel_plays (duel_id, user_id, role) VALUES (d4, a, 'challenger'), (d5, a, 'challenger'), (d6, a, 'challenger');
  PERFORM public.duel_stake_pay(d4, a, 100, 2);
  PERFORM public.duel_stake_pay(d5, a, 100, 2);
  r := public.duel_stake_pay(d6, a, 100, 2);
  ok := ok || jsonb_build_object('grenze_100', r->>'result' = 'held_limit'
    AND (SELECT coin_balance FROM public.profiles WHERE id = a) = 400);
  DELETE FROM public.duels WHERE id = d5;   -- wie „Herausforderer nie fertig“
  ok := ok || jsonb_build_object('verwerfen_erstattet', (SELECT coin_balance FROM public.profiles WHERE id = a) = 450
    AND (SELECT sum(amount) FROM public.coin_ledger WHERE duel_id = d5) = 0);
  r := public.duel_stake_pay(d6, a, 100, 2);
  ok := ok || jsonb_build_object('danach_wieder_frei', r->>'result' = 'paid');

  -- ── 5. Link annehmen im selben Schritt; nicht genug Münzen ──
  UPDATE public.duel_plays SET finished_at = now(), points = 100 WHERE duel_id = d6 AND user_id = a;
  UPDATE public.duels SET status = 'open', open_at = now(), deadline_at = now() + interval '1 day' WHERE id = d6;
  UPDATE public.profiles SET coin_balance = 5 WHERE id = c;
  r := public.duel_stake_pay(d6, c, 100, 2);
  ok := ok || jsonb_build_object('zu_wenig_muenzen', r->>'result' = 'not_enough_coins'
    AND (SELECT opponent_id IS NULL FROM public.duels WHERE id = d6)
    AND (SELECT coin_balance FROM public.profiles WHERE id = c) = 5);
  UPDATE public.profiles SET coin_balance = 100 WHERE id = c;
  r := public.duel_stake_pay(d6, c, 100, 2);
  ok := ok || jsonb_build_object('link_angenommen', r->>'result' = 'paid' AND (r->>'coin_balance')::int = 90
    AND (SELECT opponent_id = c AND accepted_at IS NOT NULL FROM public.duels WHERE id = d6)
    AND EXISTS (SELECT 1 FROM public.duel_plays WHERE duel_id = d6 AND user_id = c AND role = 'opponent' AND stake_paid_at IS NOT NULL));
  ok := ok || jsonb_build_object('link_vergeben', public.duel_stake_pay(d6, b, 100, 2)->>'result' = 'taken');

  -- ── 6. Unentschieden: jeder bekommt seins zurück ──
  UPDATE public.duel_plays SET started_at = now(), finished_at = now(), points = 100 WHERE duel_id = d6 AND user_id = c;
  bal_a := (SELECT coin_balance FROM public.profiles WHERE id = a);
  PERFORM public.duel_settle(d6, 'played', rules);
  ok := ok || jsonb_build_object('unentschieden_erstattet',
    (SELECT coin_balance FROM public.profiles WHERE id = a) = bal_a + 10
    AND (SELECT coin_balance FROM public.profiles WHERE id = c) = 100);

  -- ── 7. Frist abgelaufen (kampflos): Herausforderer bekommt nur seins ──
  INSERT INTO public.duels (department_id, subject_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (dep, subj, c, b, 'probe161_d7_xxxxxxxx', q, 25, 'direct') RETURNING id INTO d7;
  INSERT INTO public.duel_plays (duel_id, user_id, role) VALUES (d7, c, 'challenger'), (d7, b, 'opponent');
  PERFORM public.duel_stake_pay(d7, c, 100, 2);
  UPDATE public.duel_plays SET finished_at = now(), points = 100 WHERE duel_id = d7 AND user_id = c;
  UPDATE public.duels SET status = 'open', open_at = now(), deadline_at = now() + interval '1 day' WHERE id = d7;
  bal_b := (SELECT coin_balance FROM public.profiles WHERE id = b);
  PERFORM public.duel_settle(d7, 'walkover', rules);
  ok := ok || jsonb_build_object('kampflos_nur_eigener',
    (SELECT coin_balance FROM public.profiles WHERE id = c) = 100
    AND (SELECT coin_balance FROM public.profiles WHERE id = b) = bal_b);

  -- ── 8. Höchstens 2 Einsatz-Duelle je Paar und Tag (d1 zählt, d2 abgelehnt zählt nicht) ──
  UPDATE public.profiles SET coin_balance = 200 WHERE id IN (a, b);
  INSERT INTO public.duels (department_id, subject_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (dep, subj, a, b, 'probe161_d8_xxxxxxxx', q, 10, 'direct') RETURNING id INTO d8;
  INSERT INTO public.duel_plays (duel_id, user_id, role) VALUES (d8, a, 'challenger'), (d8, b, 'opponent');
  ok := ok || jsonb_build_object('paar_zweites_erlaubt', public.duel_stake_pay(d8, a, 100, 2)->>'result' = 'paid');
  INSERT INTO public.duels (department_id, subject_id, challenger_id, opponent_id, invite_code, questions, stake, match_kind)
  VALUES (dep, subj, b, a, 'probe161_d9_xxxxxxxx', q, 10, 'direct') RETURNING id INTO d9;
  INSERT INTO public.duel_plays (duel_id, user_id, role) VALUES (d9, b, 'challenger'), (d9, a, 'opponent');
  ok := ok || jsonb_build_object('paar_drittes_gesperrt', public.duel_stake_pay(d9, b, 100, 2)->>'result' = 'pair_limit'
    AND (SELECT coin_balance FROM public.profiles WHERE id = b) = 200);
  DELETE FROM public.duels WHERE id = d9;

  -- ── 9. Konto gelöscht (ohne echtes Löschen nachgestellt) ──
  -- d8: a hat gezahlt; b zahlt auch. Herausforderer „gelöscht“ → b bekommt seins zurück.
  UPDATE public.duel_plays SET finished_at = now(), points = 100 WHERE duel_id = d8 AND user_id = a;
  UPDATE public.duels SET status = 'open', open_at = now(), deadline_at = now() + interval '1 day' WHERE id = d8;
  PERFORM public.duel_stake_pay(d8, b, 100, 2);
  bal_a := (SELECT coin_balance FROM public.profiles WHERE id = a);
  bal_b := (SELECT coin_balance FROM public.profiles WHERE id = b);
  PERFORM public.duel_stake_release(d8, a, true);
  ok := ok || jsonb_build_object('herausforderer_weg_gegner_zurueck',
    (SELECT coin_balance FROM public.profiles WHERE id = b) = bal_b + 10
    AND (SELECT coin_balance FROM public.profiles WHERE id = a) = bal_a);
  -- Gegner „gelöscht“ (Protokollzeile ohne Person) → Herausforderer bekommt alles
  -- d4: a hat 50 gezahlt; dazu eine Zahlung von 30, deren Konto schon gelöscht ist.
  INSERT INTO public.coin_ledger (user_id, duel_id, amount, kind) VALUES (NULL, d4, -30, 'stake_paid');
  bal_a := (SELECT coin_balance FROM public.profiles WHERE id = a);
  PERFORM public.duel_stake_release(d4, a, false);
  ok := ok || jsonb_build_object('gegner_weg_herausforderer_alles',
    (SELECT coin_balance FROM public.profiles WHERE id = a) = bal_a + 80);

  -- ── 10. Rechte ──
  ok := ok || jsonb_build_object(
    'pay_nur_server', NOT has_function_privilege('authenticated', 'public.duel_stake_pay(uuid,uuid,integer,integer)', 'EXECUTE')
      AND NOT has_function_privilege('anon', 'public.duel_stake_pay(uuid,uuid,integer,integer)', 'EXECUTE')
      AND has_function_privilege('service_role', 'public.duel_stake_pay(uuid,uuid,integer,integer)', 'EXECUTE'),
    'decline_nur_server', NOT has_function_privilege('authenticated', 'public.duel_decline(uuid,uuid,jsonb)', 'EXECUTE')
      AND has_function_privilege('service_role', 'public.duel_decline(uuid,uuid,jsonb)', 'EXECUTE'),
    'helfer_niemand', NOT has_function_privilege('service_role', 'public.duel_stake_credit(uuid,uuid,integer,text)', 'EXECUTE')
      AND NOT has_function_privilege('authenticated', 'public.duel_stake_release(uuid,uuid,boolean)', 'EXECUTE'),
    'protokoll_geschuetzt', NOT has_table_privilege('authenticated', 'public.coin_ledger', 'SELECT')
      AND NOT has_table_privilege('anon', 'public.coin_ledger', 'SELECT')
      AND (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.coin_ledger'::regclass));

  RAISE EXCEPTION 'PROBE-ERGEBNIS: alles_true=% · %',
    NOT EXISTS (SELECT 1 FROM jsonb_each(ok) e WHERE e.value <> 'true'::jsonb), ok;
END $$;
