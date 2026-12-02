-- PROJ-145 (Tempo): Baum zählt in der Datenbank, Lese-Regeln prüfen die Anmeldung einmal je Abruf.
-- Rückweg: 20261204_proj145_tempo_zaehlung_down.sql
--
-- Teil 1 – content_question_counts: Summen statt Einzelzeilen für den Inhalts-Baum (bisher ≈ 8.300
-- Zeilen in 1000er-Paketen). Zählregel wie loadCountableQuestions (PROJ-131): nicht im Papierkorb,
-- nur Fächer aus p_subject_ids (NULL = alle), mindestens ein Fach, private nur für den Super-Admin.
-- Gruppiert nach der Fächer-Menge je Frage, damit „Alle Fächer“ jede Frage weiter nur einmal zählt.
-- SECURITY INVOKER: es gelten die Lese-Regeln der aufrufenden Person.
--
-- Teil 2 – gleiche Regeln, schneller: `auth.role()` in `(select auth.role())`. Postgres wertet den
-- Ausdruck dann einmal je Abruf aus statt je Zeile (Supabase-Empfehlung). Die Bedeutung bleibt gleich.

BEGIN;

CREATE OR REPLACE FUNCTION public.content_question_counts(p_subject_ids uuid[] DEFAULT NULL)
RETURNS TABLE (topic_id uuid, class_level integer, is_active boolean, subject_ids uuid[], n bigint)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  SELECT q.topic_id, q.class_level::integer, q.is_active, s.subject_ids, count(*)
  FROM public.questions q
  CROSS JOIN LATERAL (
    SELECT array_agg(DISTINCT qs.subject_id ORDER BY qs.subject_id) AS subject_ids
    FROM public.question_subjects qs
    WHERE qs.question_id = q.id
      AND (p_subject_ids IS NULL OR qs.subject_id = ANY (p_subject_ids))
  ) s
  WHERE q.deleted_at IS NULL
    AND (NOT q.is_private OR (SELECT public.is_admin()))
    AND s.subject_ids IS NOT NULL
  GROUP BY 1, 2, 3, 4;
$$;

REVOKE ALL ON FUNCTION public.content_question_counts(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.content_question_counts(uuid[]) TO authenticated, service_role;

ALTER POLICY subjects_authenticated_read ON public.subjects
  USING ((SELECT auth.role()) = 'authenticated');

ALTER POLICY question_subjects_authenticated_read ON public.question_subjects
  USING ((SELECT auth.role()) = 'authenticated');

ALTER POLICY questions_read ON public.questions
  USING (
    (SELECT auth.role()) = 'authenticated'
    AND CASE
      WHEN is_private THEN can_manage_private_question(owner_id)
      ELSE (is_active = true) OR can_admin_question(id)
    END
  );

ALTER POLICY answer_options_authenticated_read ON public.answer_options
  USING ((SELECT auth.role()) = 'authenticated' AND can_read_question_options(question_id));

COMMIT;

NOTIFY pgrst, 'reload schema';
