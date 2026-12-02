-- PROJ-145: Probe nach dem Einspielen von 20261204_proj145_tempo_zaehlung.sql (nur lesend).
-- Erwartet eine Zeile mit funktion = true, policies_schnell = 4, abweichungen = 0.
WITH neu AS (
  SELECT sid, sum(n) AS total, sum(n) FILTER (WHERE NOT is_active) AS hidden
  FROM public.content_question_counts(NULL), unnest(subject_ids) AS sid
  GROUP BY sid
), alt AS (
  SELECT qs.subject_id AS sid, count(DISTINCT q.id) AS total,
         count(DISTINCT q.id) FILTER (WHERE NOT q.is_active) AS hidden
  FROM public.questions q JOIN public.question_subjects qs ON qs.question_id = q.id
  WHERE q.deleted_at IS NULL AND NOT q.is_private
  GROUP BY 1
)
SELECT
  to_regprocedure('public.content_question_counts(uuid[])') IS NOT NULL AS funktion,
  (SELECT count(*) FROM pg_policies
    WHERE policyname IN ('subjects_authenticated_read', 'question_subjects_authenticated_read',
                         'questions_read', 'answer_options_authenticated_read')
      AND qual ILIKE '%SELECT auth.role()%') AS policies_schnell,
  (SELECT count(*) FROM alt FULL JOIN neu USING (sid)
    WHERE alt.total IS DISTINCT FROM neu.total
       OR coalesce(alt.hidden, 0) IS DISTINCT FROM coalesce(neu.hidden, 0)) AS abweichungen;
