-- Probe zu 20261219_proj161_muenzbuch_kontoloeschung.sql – NACH der Migration ausführen.
-- Ändert nichts dauerhaft: endet ABSICHTLICH mit „PROBE-ERGEBNIS“ (alles wird zurückgenommen).
-- Legt ein Wegwerf-Konto an, bucht eine Münz-Zeile, löscht das Konto und schaut nach.
DO $$
DECLARE
  u uuid := gen_random_uuid();
  fk_cascade boolean;
  vorher int; nachher int;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'duel_coin_ledger_user_id_fkey'
       AND conrelid = 'public.duel_coin_ledger'::regclass
       AND confrelid = 'auth.users'::regclass
       AND confdeltype = 'c'
  ) INTO fk_cascade;

  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          'probe161-' || u || '@example.invalid', '{}', '{}', now(), now());
  INSERT INTO public.duel_coin_ledger (duel_id, user_id, kind, amount, reason)
  VALUES (gen_random_uuid(), u, 'stake', -10, 'challenger');
  SELECT count(*) INTO vorher FROM public.duel_coin_ledger WHERE user_id = u;
  DELETE FROM auth.users WHERE id = u;
  SELECT count(*) INTO nachher FROM public.duel_coin_ledger WHERE user_id = u;

  RAISE EXCEPTION 'PROBE-ERGEBNIS: fk_cascade=% (soll true), zeilen_vorher=% (soll 1), zeilen_nachher=% (soll 0)',
    fk_cascade, vorher, nachher;
END
$$;
