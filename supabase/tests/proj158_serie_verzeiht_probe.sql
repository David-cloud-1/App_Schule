-- Probe zu 20261220_proj158_serie_verzeiht.sql – NACH der Migration ausführen.
-- Ändert nichts dauerhaft: endet ABSICHTLICH mit „PROBE-ERGEBNIS“ (alles wird zurückgenommen).
-- Legt ein Wegwerf-Konto an und spielt Lerntag, Rettung, Hinweis, Kauf und Löschen durch.
DO $$
DECLARE
  u uuid := gen_random_uuid();
  heute date := (now() AT TIME ZONE 'Europe/Berlin')::date;
  woche date := date_trunc('week', (now() AT TIME ZONE 'Europe/Berlin'))::date;
  start_freezes int; start_woche_ok boolean;
  falsch_erwartet boolean; richtig boolean;
  nach_streak int; nach_freezes int; buch_rettung int;
  hinweis1 int; hinweis2 int;
  kauf1 jsonb; kauf2 jsonb; kauf_arm jsonb;
  muenzen_nach int; buch_kauf int;
  reward jsonb; streak_nach_reward int;
  rechte_ok boolean; rls_ok boolean;
  badge_ok boolean; buch_geloescht int;
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          'probe158-' || u || '@example.invalid', '{}', '{}', now(), now());
  -- Profil legt der Trigger on_auth_user_created an

  SELECT streak_freezes, freeze_credit_week = woche INTO start_freezes, start_woche_ok FROM public.profiles WHERE id = u;

  -- Serie 4, vorgestern gelernt, 1 Freeze → heute rettet ein Freeze
  UPDATE public.profiles SET current_streak = 4, longest_streak = 4, last_session_date = heute - 2, coin_balance = 40 WHERE id = u;

  -- Falsche Erwartung (Vorrat 0 statt 1) → nichts geschrieben
  falsch_erwartet := public.apply_learning_day(u, heute - 2, 0::smallint, woche, heute, 5, 5, 0::smallint, woche, false, 1::smallint);
  richtig         := public.apply_learning_day(u, heute - 2, 1::smallint, woche, heute, 5, 5, 0::smallint, woche, false, 1::smallint);
  SELECT current_streak, streak_freezes INTO nach_streak, nach_freezes FROM public.profiles WHERE id = u;
  SELECT count(*) INTO buch_rettung FROM public.streak_freeze_ledger WHERE user_id = u AND reason = 'rescue' AND delta = -1;

  hinweis1 := public.take_freeze_notice(u);
  hinweis2 := public.take_freeze_notice(u);

  -- XP/Münzen buchen fasst die Serie nicht an
  reward := public.book_reward(u, 10, 5);
  SELECT current_streak INTO streak_nach_reward FROM public.profiles WHERE id = u;

  -- Kauf als dieses Konto (auth.uid())
  PERFORM set_config('request.jwt.claim.sub', u::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  kauf1 := public.buy_streak_freeze();   -- 45 Münzen, Vorrat 0 → 1
  UPDATE public.profiles SET coin_balance = 10 WHERE id = u;
  kauf_arm := public.buy_streak_freeze(); -- zu wenig Münzen
  UPDATE public.profiles SET coin_balance = 100, streak_freezes = 2 WHERE id = u;
  kauf2 := public.buy_streak_freeze();   -- Vorrat voll
  SELECT coin_balance INTO muenzen_nach FROM public.profiles WHERE id = u;
  SELECT count(*) INTO buch_kauf FROM public.streak_freeze_ledger WHERE user_id = u AND reason = 'purchase' AND coins_paid > 0;

  rechte_ok :=
        NOT has_function_privilege('authenticated', 'public.apply_learning_day(uuid, date, smallint, date, date, integer, integer, smallint, date, boolean, smallint)', 'EXECUTE')
    AND NOT has_function_privilege('authenticated', 'public.book_reward(uuid, integer, integer)', 'EXECUTE')
    AND NOT has_function_privilege('authenticated', 'public.take_freeze_notice(uuid)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.buy_streak_freeze()', 'EXECUTE')
    AND has_function_privilege('authenticated', 'public.buy_streak_freeze()', 'EXECUTE')
    AND NOT has_column_privilege('authenticated', 'public.profiles', 'streak_freezes', 'UPDATE')
    AND NOT has_table_privilege('authenticated', 'public.streak_freeze_ledger', 'INSERT');
  SELECT relrowsecurity INTO rls_ok FROM pg_class WHERE oid = 'public.streak_freeze_ledger'::regclass;

  SELECT (SELECT sort_order FROM public.badges WHERE id = 'second_day') = 4
     AND (SELECT sort_order FROM public.badges WHERE id = 'fire_starter') = 5
    INTO badge_ok;

  DELETE FROM auth.users WHERE id = u;
  SELECT count(*) INTO buch_geloescht FROM public.streak_freeze_ledger WHERE user_id = u;

  RAISE EXCEPTION E'PROBE-ERGEBNIS:\n start_freezes=% (soll 1), start_woche_ok=% (soll true)\n falsch_erwartet=% (soll false), richtig=% (soll true), streak=% (soll 5), freezes=% (soll 0), buch_rettung=% (soll 1)\n hinweis1=% (soll 1), hinweis2=% (soll leer)\n reward=% (total_xp 10, coin_balance 45), streak_nach_reward=% (soll 5)\n kauf1=% (ok, freezes 1, coin_balance 15)\n kauf_arm=% (insufficient_funds)\n kauf2=% (freeze_stock_full), muenzen_nach=% (soll 100), buch_kauf=% (soll 1)\n rechte_ok=% rls_ok=% badge_ok=% (alle true), buch_geloescht=% (soll 0)',
    start_freezes, start_woche_ok,
    falsch_erwartet, richtig, nach_streak, nach_freezes, buch_rettung,
    hinweis1, hinweis2,
    reward, streak_nach_reward,
    kauf1, kauf_arm, kauf2, muenzen_nach, buch_kauf,
    rechte_ok, rls_ok, badge_ok, buch_geloescht;
END
$$;
