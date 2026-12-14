-- Probe zu 20261216_proj160_duell_gegner_finden.sql – NACH der Migration im SQL-Editor ausführen.
-- Sie ändert nichts dauerhaft und endet ABSICHTLICH mit einem Fehler „PROBE-ERGEBNIS“.
-- Nur der Text hinter „PROBE-ERGEBNIS“ zählt.
DO $$
DECLARE
  spalte_weg boolean;
  spalte_schalter boolean;
  schalter_standard text;
  falsche_wege int;
  direkt_bestand int;
  eine_offene_sperre boolean;
  listen_index boolean;
  auth_schreibt_schalter boolean;
  auth_liest_duelle boolean;
  unbekannter_weg_abgelehnt boolean := false;
BEGIN
  SELECT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'duels' AND column_name = 'match_kind') INTO spalte_weg;
  SELECT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'duel_challenges_allowed') INTO spalte_schalter;
  SELECT column_default INTO schalter_standard FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'duel_challenges_allowed';
  SELECT count(*) INTO falsche_wege FROM public.duels WHERE match_kind NOT IN ('link', 'direct', 'random', 'open');
  SELECT count(*) INTO direkt_bestand FROM public.duels
   WHERE opponent_id IS NOT NULL AND accepted_at IS NULL AND match_kind <> 'direct';
  SELECT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'uq_duels_one_open_challenge') INTO eine_offene_sperre;
  SELECT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_duels_open_challenges') INTO listen_index;
  SELECT has_column_privilege('authenticated', 'public.profiles', 'duel_challenges_allowed', 'UPDATE') INTO auth_schreibt_schalter;
  SELECT has_table_privilege('authenticated', 'public.duels', 'SELECT') INTO auth_liest_duelle;

  BEGIN
    INSERT INTO public.duels (department_id, challenger_id, invite_code, questions, match_kind)
    SELECT p.department_id, p.id, 'probeprobeprobeprobe160', '[]'::jsonb, 'alle'
      FROM public.profiles p WHERE p.department_id IS NOT NULL LIMIT 1;
  EXCEPTION WHEN check_violation THEN unbekannter_weg_abgelehnt := true;
  END;

  RAISE EXCEPTION 'PROBE-ERGEBNIS: spalte_weg=% (soll true), spalte_schalter=% (soll true), schalter_standard=% (soll true), falsche_wege=% (soll 0), direkt_bestand_falsch=% (soll 0), eine_offene_sperre=% (soll true), listen_index=% (soll true), angemeldet_schreibt_schalter=% (soll false), angemeldet_liest_duelle=% (soll false), unbekannter_weg_abgelehnt=% (soll true)',
    spalte_weg, spalte_schalter, schalter_standard, falsche_wege, direkt_bestand, eine_offene_sperre, listen_index,
    auth_schreibt_schalter, auth_liest_duelle, unbekannter_weg_abgelehnt;
END $$;
