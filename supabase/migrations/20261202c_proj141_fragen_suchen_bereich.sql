-- PROJ-141 (Fehler nach dem Deploy): PostgREST kann das Ergebnis einer Funktion nicht nach
-- eingebetteten Tabellen filtern (400 „column pgrst_call.department_id does not exist“).
-- Bereich und Fach werden deshalb in der Datenbank eingeschränkt.
--
-- Die Sichtbarkeit entscheidet unverändert fragen_suchen; diese Funktion lässt nur Zeilen weg:
-- Fragen ohne nicht gelöschtes Fach, außerhalb der Bereiche bzw. Fächer.
-- Rein additiv. Rückweg: 20261202c_proj141_fragen_suchen_bereich_down.sql

CREATE OR REPLACE FUNCTION public.fragen_suchen_im_bereich(
  p_woerter  jsonb,
  p_bereiche uuid[] DEFAULT NULL,
  p_faecher  uuid[] DEFAULT NULL
)
RETURNS SETOF public.questions
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT q.*
  FROM public.fragen_suchen(p_woerter) q
  WHERE EXISTS (
    SELECT 1
    FROM public.question_subjects qs
    JOIN public.subjects s ON s.id = qs.subject_id
    WHERE qs.question_id = q.id
      AND s.deleted_at IS NULL
      AND (p_bereiche IS NULL OR s.department_id = ANY (p_bereiche))
      AND (p_faecher IS NULL OR s.id = ANY (p_faecher))
  );
$$;

REVOKE ALL ON FUNCTION public.fragen_suchen_im_bereich(jsonb, uuid[], uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fragen_suchen_im_bereich(jsonb, uuid[], uuid[]) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
