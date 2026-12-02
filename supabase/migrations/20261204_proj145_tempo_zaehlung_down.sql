-- Rückweg zu 20261204_proj145_tempo_zaehlung.sql: Funktion weg, Lese-Regeln wie vorher.
BEGIN;

DROP FUNCTION IF EXISTS public.content_question_counts(uuid[]);

ALTER POLICY subjects_authenticated_read ON public.subjects
  USING (auth.role() = 'authenticated');

ALTER POLICY question_subjects_authenticated_read ON public.question_subjects
  USING (auth.role() = 'authenticated');

ALTER POLICY questions_read ON public.questions
  USING (
    auth.role() = 'authenticated'
    AND CASE
      WHEN is_private THEN can_manage_private_question(owner_id)
      ELSE (is_active = true) OR can_admin_question(id)
    END
  );

ALTER POLICY answer_options_authenticated_read ON public.answer_options
  USING (auth.role() = 'authenticated' AND can_read_question_options(question_id));

COMMIT;

NOTIFY pgrst, 'reload schema';
