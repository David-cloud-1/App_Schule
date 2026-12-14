import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { loadLastChanges } from '@/lib/content-history'
import { requireContentAdmin, writeAuditLog } from '../_lib/auth'
import { attachAnswerKey } from '@/lib/answer-key'
import { createServiceClient } from '@/lib/supabase-server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { loadHiddenInfo } from '@/lib/hidden-info'
import { listenWoerter, woerterFuerDatenbank } from '@/lib/schnellsuche-server'

const ListQuerySchema = z.object({
  q: z.string().optional(),
  subject: z.string().optional(),
  // PROJ-85: Kürzel sind nicht bereichsübergreifend eindeutig, der Inhalts-Baum filtert nach ID
  subject_id: z.string().uuid().optional(),
  status: z.enum(['active', 'inactive', 'all']).default('all'),
  difficulty: z.enum(['leicht', 'mittel', 'schwer']).optional(),
  class_level: z.coerce.number().int().refine((v) => [10, 11, 12].includes(v)).optional(),
  topic_id: z.string().uuid().optional(),
  // PROJ-131: eine einzelne Frage, z. B. aufgeklappt im Reiter „Schwierig“
  question_id: z.string().uuid().optional(),
  missing_class_level: z.enum(['true']).optional(),
  missing_topic: z.enum(['true']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  sort: z.enum(['created_at', 'difficulty', 'question_text']).default('created_at'),
  sort_dir: z.enum(['asc', 'desc']).default('desc'),
})

const AnswerSchema = z.object({
  text: z.string().min(1).max(500),
  is_correct: z.boolean(),
})

const CreateQuestionSchema = z.object({
  question_text: z.string().min(1).max(1000),
  difficulty: z.enum(['leicht', 'mittel', 'schwer']),
  explanation: z.string().max(2000).optional().nullable(),
  type: z.enum(['multiple_choice', 'open']).default('multiple_choice'),
  sample_answer: z.string().max(2000).optional().nullable(),
  answers: z.array(AnswerSchema).length(5).optional(),
  subject_ids: z.array(z.string().uuid()).min(1),
  class_level: z.union([z.literal(10), z.literal(11), z.literal(12), z.null()]),
  topic_id: z.string().uuid().nullable().optional(),
  // PROJ-132: „Für Azubis sichtbar“ im Formular (Standard: an)
  is_active: z.boolean().default(true),
}).refine(
  (val) => val.type === 'open' || (val.answers && val.answers.length === 5),
  { message: 'Multiple-Choice-Fragen benötigen genau 5 Antworten.', path: ['answers'] }
)

const PAGE_SIZE = 25

export async function GET(request: NextRequest) {
  const auth = await requireContentAdmin()
  if (auth.error) return auth.error
  const { supabase, isSuperAdmin } = auth

  const parsed = ListQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  )
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { q, subject, subject_id, status, difficulty, class_level, topic_id, question_id, missing_class_level, missing_topic, page, sort, sort_dir } = parsed.data
  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  // Fragen haben keine eigene department_id — der Bereich kommt über das
  // verknüpfte Fach. Gefiltert wird über einen zweiten, aliasierten
  // Inner-Join-Embed derselben Beziehung (qs_filter) statt über eine
  // vorab geladene ID-Liste: Bei ~3800 Fragen pro Bereich würde eine
  // .in('id', [...]) sonst eine URL weit über jedem Längenlimit erzeugen
  // und die Anfrage scheitern lassen (PROJ-24-Regression, 2026-10-01).
  // Kürzel („KSK“) gibt es in mehreren Bereichen: gesucht wird im Bereich der
  // Bereichsleiste (PROJ-70), in „Alle Bereiche“ in allen. Die Treffer-IDs sind
  // wenige, eine kurze .in()-Liste ist hier unbedenklich.
  let subjectIds: string[] | null = null
  if (subject) {
    let subjectQuery = supabase.from('subjects').select('id').eq('code', subject.trim().toUpperCase())
    if (auth.scopeDepartmentIds) subjectQuery = subjectQuery.in('department_id', auth.scopeDepartmentIds)
    const { data: subjectRows } = await subjectQuery
    subjectIds = ((subjectRows ?? []) as { id: string }[]).map((r) => r.id)
    if (subjectIds.length === 0) {
      return NextResponse.json({ questions: [], total: 0, page, totalPages: 0 })
    }
  }

  const columns = `
        id,
        question_text,
        explanation,
        difficulty,
        type,
        sample_answer,
        class_level,
        topic_id,
        is_active,
        assessment_only,
        is_private,
        owner_id,
        created_at,
        deleted_at,
        version_number,
        answer_options ( id, option_text, display_order ),
        question_subjects ( subjects ( id, code, name, departments ( name, code ) ) ),
        topics ( id, name )
      `
  // Suche (PROJ-131, seit PROJ-141 Wort für Wort, ä = ae): Fragetext oder Antworten über die
  // Datenbankfunktion fragen_suchen_im_bereich. PostgREST kann das Ergebnis einer Funktion nicht
  // nach eingebetteten Tabellen filtern: Bereich, Fach und gelöschte Fächer prüft die Funktion.
  // Alle anderen Filter- und Sortierspalten müssen in `columns` stehen.
  const woerter = q ? listenWoerter(q) : []
  const suche = woerter.length > 0
  const ohneSuche = () =>
    supabase
      .from('questions')
      .select(`${columns}, qs_filter:question_subjects!inner ( subject_id, subjects!inner ( department_id ) )`, {
        count: 'exact',
      })
  let faecher = subjectIds
  if (subject_id) faecher = !faecher || faecher.includes(subject_id) ? [subject_id] : []
  let query = suche
    ? (supabase
        .rpc(
          'fragen_suchen_im_bereich',
          { p_woerter: woerterFuerDatenbank(woerter), p_bereiche: auth.scopeDepartmentIds, p_faecher: faecher },
          { count: 'exact' },
        )
        .select(columns) as unknown as ReturnType<typeof ohneSuche>)
    : ohneSuche()
  query = query
    .is('deleted_at', null)
    // Für Azubis sichtbare Fragen zuerst, ausgeblendete am Ende (sonst stehen bei „Alle Fragen“
    // oft ausgeblendete ganz oben und die Liste wirkt leer)
    .order('is_active', { ascending: false })
    .order(sort, { ascending: sort_dir === 'asc' })
    // Zweiter Schlüssel, damit „Weitere anzeigen“ keine Zeile doppelt oder gar nicht zeigt
    .order('id')

  if (!suche) {
    // Zählregel (PROJ-131): Fragen an gelöschten Fächern gehören nicht dazu
    query = query.is('qs_filter.subjects.deleted_at', null)
    if (auth.scopeDepartmentIds) query = query.in('qs_filter.subjects.department_id', auth.scopeDepartmentIds)
    if (subjectIds) query = query.in('qs_filter.subject_id', subjectIds)
    if (subject_id) query = query.eq('qs_filter.subject_id', subject_id)
  }

  // PROJ-46 (E6): private Nachweis-Fragen gehören nicht in die
  // Fragenverwaltung der Bereichs-Admins — nur der Super-Admin sieht sie
  // (mit dem Vermerk "privat" in der Oberfläche).
  if (!isSuperAdmin) {
    query = query.eq('is_private', false)
  }

  if (difficulty) {
    query = query.eq('difficulty', difficulty)
  }
  if (class_level) {
    query = query.eq('class_level', class_level)
  }
  if (topic_id) {
    query = query.eq('topic_id', topic_id)
  }
  if (question_id) {
    query = query.eq('id', question_id)
  }
  if (missing_class_level === 'true') {
    query = query.is('class_level', null)
  }
  if (missing_topic === 'true') {
    query = query.is('topic_id', null)
  }
  if (status === 'active') {
    query = query.eq('is_active', true)
  } else if (status === 'inactive') {
    query = query.eq('is_active', false)
  }
  const { data, error, count } = await query.range(from, to)
  if (error) {
    console.error('[GET /api/admin/questions]', error)
    return NextResponse.json({ error: 'Failed to fetch questions' }, { status: 500 })
  }

  // PROJ-145: Lösungsschlüssel, „Zuletzt geändert“ und „Ausgeblendet von“ brauchen nur die IDs
  // der Seite und laufen gleichzeitig statt nacheinander.
  const rows = data ?? []
  const pageIds = rows.map((q) => q.id as string)
  const hiddenIds = rows.filter((q) => (q as { is_active?: boolean }).is_active === false).map((q) => q.id as string)
  const [withKey, lastChangeMap, hiddenInfo] = await Promise.all([
    // is_correct via the service client: the authenticated role (admins
    // included) no longer has SELECT on that column (PROJ-21).
    attachAnswerKey(rows),
    // "Zuletzt geändert von <Name> am <Datum>" (PROJ-47): eine Abfrage für die Seite
    loadLastChanges(supabase, 'question', pageIds),
    // „Ausgeblendet von … am …“ (PROJ-131, B40)
    hiddenIds.length === 0
      ? Promise.resolve(new Map<string, string>())
      : loadHiddenInfo(createServiceClient() as unknown as SupabaseClient, hiddenIds).catch((infoError) => {
          console.error('[GET /api/admin/questions] hidden info', infoError)
          return new Map<string, string>()
        }),
  ])

  const questions = withKey.map((q) => {
    // qs_filter diente nur dem Bereichsfilter (s. o.) und gehört nicht in die Antwort.
    const { qs_filter: _qsFilter, ...rest } = q as typeof q & { qs_filter?: unknown }
    const lastChange = lastChangeMap.get(q.id as string) ?? null
    return {
      ...rest,
      answer_options: [...(rest.answer_options ?? [])].sort(
        (a: { display_order: number }, b: { display_order: number }) =>
          a.display_order - b.display_order
      ),
      last_changed_by: lastChange?.name ?? null,
      last_changed_at: lastChange?.at ?? null,
      hidden_info: hiddenInfo.get(q.id as string) ?? null,
    }
  })

  const total = count ?? 0
  const totalPages = total === 0 ? 0 : Math.ceil(total / PAGE_SIZE)

  return NextResponse.json({ questions, total, page, totalPages })
}

export async function POST(request: NextRequest) {
  const auth = await requireContentAdmin()
  if (auth.error) return auth.error
  const { supabase, user } = auth

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = CreateQuestionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid payload', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { question_text, difficulty, explanation, type, sample_answer, answers, subject_ids, class_level, topic_id, is_active } = parsed.data

  // Exactly one correct answer required for MC
  if (type === 'multiple_choice' && answers) {
    const correctCount = answers.filter((a) => a.is_correct).length
    if (correctCount !== 1) {
      return NextResponse.json(
        { error: 'Es muss genau eine richtige Antwort geben.' },
        { status: 400 }
      )
    }
  }

  // 1. Insert question
  const { data: question, error: qErr } = await supabase
    .from('questions')
    .insert({
      question_text,
      difficulty,
      explanation: explanation ?? null,
      type,
      sample_answer: sample_answer ?? null,
      is_active,
      class_level: class_level ?? null,
      topic_id: topic_id ?? null,
    })
    .select('id')
    .single()

  if (qErr || !question) {
    console.error('[POST /api/admin/questions] question insert', qErr)
    return NextResponse.json({ error: 'Failed to create question' }, { status: 500 })
  }

  // 2. Insert answer options (MC only)
  if (type === 'multiple_choice' && answers) {
    const answerRows = answers.map((a, idx) => ({
      question_id: question.id,
      option_text: a.text,
      is_correct: a.is_correct,
      display_order: idx + 1,
    }))
    const { error: aErr } = await supabase.from('answer_options').insert(answerRows)
    if (aErr) {
      console.error('[POST /api/admin/questions] answer insert', aErr)
      await supabase.from('questions').delete().eq('id', question.id)
      return NextResponse.json({ error: 'Failed to create answer options' }, { status: 500 })
    }
  }

  // 3. Link subjects
  const linkRows = subject_ids.map((sid) => ({
    question_id: question.id,
    subject_id: sid,
  }))
  const { error: lErr } = await supabase.from('question_subjects').insert(linkRows)
  if (lErr) {
    console.error('[POST /api/admin/questions] subject link', lErr)
    return NextResponse.json({ error: 'Failed to link subjects' }, { status: 500 })
  }

  await writeAuditLog(supabase, {
    admin_id: user.id,
    action_type: 'question.create',
    object_type: 'question',
    object_id: question.id,
    object_label: question_text.slice(0, 80),
  })

  return NextResponse.json({ id: question.id }, { status: 201 })
}
