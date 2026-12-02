import type { SupabaseClient } from '@supabase/supabase-js'
import type { CountableQuestionRow } from '@/lib/question-count'

const PAGE_SIZE = 1000
// Obergrenze gegen Endlosschleifen: 50.000 Fragen je Bereich sind weit mehr als geplant.
const MAX_PAGES = 50
const SELECT = 'topic_id, class_level, is_active, question_subjects!inner(subject_id)'

/** Fehlercodes, wenn die Datenbankfunktion (noch) nicht eingespielt ist */
const FUNCTION_MISSING = new Set(['PGRST202', '42883'])

type CountRow = {
  topic_id: string | null
  class_level: number | null
  is_active: boolean
  subject_ids: string[] | null
  n: number | string
}

/**
 * Fragen nach der Zählregel (PROJ-131): nicht im Papierkorb, im Bereich
 * (`subjectIds`, `null` = alle Bereiche), private nur für den Super-Admin.
 *
 * PROJ-145: Die Datenbank zählt (`content_question_counts`) und liefert ein paar
 * hundert Summen-Zeilen mit `n` statt tausender Einzelzeilen. Die private-Regel
 * prüft die Funktion selbst (`is_admin()`), `isSuperAdmin` gilt nur noch für den
 * Rückweg. Fehlt die Funktion (Migration noch nicht eingespielt), wird wie
 * bisher Seite für Seite geladen. Wirft bei einem Datenbankfehler.
 */
export async function loadCountableQuestions(
  supabase: SupabaseClient,
  { subjectIds, isSuperAdmin }: { subjectIds: string[] | null; isSuperAdmin: boolean },
): Promise<CountableQuestionRow[]> {
  if (typeof supabase.rpc === 'function') {
    const { data, error } = await supabase.rpc('content_question_counts', { p_subject_ids: subjectIds })
    if (!error) {
      return ((data ?? []) as CountRow[]).map((r) => ({
        topic_id: r.topic_id,
        class_level: r.class_level,
        is_active: r.is_active,
        question_subjects: (r.subject_ids ?? []).map((subject_id) => ({ subject_id })),
        n: Number(r.n),
      }))
    }
    if (!FUNCTION_MISSING.has((error as { code?: string }).code ?? '')) throw error
    console.warn('[loadCountableQuestions] content_question_counts fehlt, lade Einzelzeilen')
  }
  return loadRows(supabase, { subjectIds, isSuperAdmin })
}

/** Bisheriger Weg: alle Zeilen in 1000er-Seiten, gleichzeitig. */
async function loadRows(
  supabase: SupabaseClient,
  { subjectIds, isSuperAdmin }: { subjectIds: string[] | null; isSuperAdmin: boolean },
): Promise<CountableQuestionRow[]> {
  const query = (select: string, head = false) => {
    let q = supabase
      .from('questions')
      .select(select, head ? { count: 'exact', head: true } : undefined)
      .is('deleted_at', null)
    if (!isSuperAdmin) q = q.eq('is_private', false)
    if (subjectIds) q = q.in('question_subjects.subject_id', subjectIds)
    return q
  }

  const { count, error } = await query(SELECT, true)
  if (error) throw error
  const pages = Math.min(MAX_PAGES, Math.ceil((count ?? 0) / PAGE_SIZE))
  const results = await Promise.all(
    Array.from({ length: pages }, (_, page) =>
      query(SELECT)
        .order('id')
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1),
    ),
  )
  const rows: CountableQuestionRow[] = []
  for (const { data, error: pageError } of results) {
    if (pageError) throw pageError
    rows.push(...((data ?? []) as unknown as CountableQuestionRow[]))
  }
  return rows
}
