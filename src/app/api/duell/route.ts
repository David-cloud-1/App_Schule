import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser, getDepartmentSubjectIds } from '@/lib/departments-server'
import {
  DUEL_MAX_RUNNING_AS_CHALLENGER,
  DUEL_RESULT_CARD_DAYS,
  DuelCreateRequestSchema,
  buildRecent,
  buildRecord,
  canPlay,
  type DuelCard,
  type DuelOverview,
  type DuelPlayRow,
  type DuelRow,
} from '@/lib/duell'
import {
  DUEL_COLS,
  hasRecentDuel,
  isDuelLoadError,
  loadBannedIds,
  loadNames,
  loadPlays,
  loadProfiles,
  loadSubjects,
  newInviteCode,
  pickDuelQuestions,
  settleDueForUser,
} from '@/lib/duell-server'
import { badRequest, readJson, requirePlayer, studentsOnly } from './helpers'

/**
 * GET /api/duell (PROJ-159) — Übersicht: wartet auf dich, wartet auf Gegner,
 * neue Ergebnisse, zuletzt gespielt, Bilanz. Rechnet vorher Fälliges ab.
 */
export async function GET() {
  const { user, denied } = await requirePlayer()
  if (denied) return denied

  const service = createServiceClient()
  const nowMs = Date.now()
  await settleDueForUser(service, user.id, nowMs)

  const { data, error } = await service
    .from('duels')
    .select(DUEL_COLS)
    .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`)
    .order('created_at', { ascending: false })
    .limit(500)
  if (error) {
    console.error('[GET /api/duell]', error)
    return NextResponse.json({ error: 'Duelle konnten nicht geladen werden' }, { status: 500 })
  }
  const duels = (data ?? []) as DuelRow[]
  const plays = await loadPlays(service, duels.map((d) => d.id))
  if (isDuelLoadError(plays)) return NextResponse.json({ error: plays.message }, { status: plays.status })

  const playOf = (duelId: string, userId: string): DuelPlayRow | null =>
    plays.find((p) => p.duel_id === duelId && p.user_id === userId) ?? null
  const otherOf = (d: DuelRow) => (d.challenger_id === user.id ? d.opponent_id : d.challenger_id)

  const finished = duels.filter((d) => d.status === 'finished')
  // Gesperrte Konten erscheinen nicht in „Zuletzt gespielt“ (BUG-2)
  const recentAll = buildRecent(finished, user.id, nowMs)
  const bannedRecent = await loadBannedIds(service, recentAll.map((r) => r.user_id), nowMs)
  const recentBase = recentAll.filter((r) => !bannedRecent.has(r.user_id))

  const [names, subjects] = await Promise.all([
    loadNames(service, [...duels.map(otherOf), ...recentBase.map((r) => r.user_id)].filter((x): x is string => !!x)),
    loadSubjects(service, duels.map((d) => d.subject_id)),
  ])

  const card = (d: DuelRow): DuelCard => {
    const other = otherOf(d)
    const mine = playOf(d.id, user.id)
    const subject = d.subject_id ? subjects.get(d.subject_id) : undefined
    return {
      id: d.id,
      role: d.challenger_id === user.id ? 'challenger' : 'opponent',
      other: { id: other, name: other ? names.get(other) ?? null : null },
      subject_code: subject?.code ?? null,
      subject_name: subject?.name ?? null,
      deadline_at: d.deadline_at,
      my_points: mine?.finished_at ? mine.points : null,
      invite_code: d.challenger_id === user.id && !d.opponent_id && d.status === 'open' ? d.invite_code : null,
      outcome: mine?.outcome ?? null,
    }
  }

  const waitingForMe = duels.filter((d) => {
    if (d.status === 'finished') return false
    const role = d.challenger_id === user.id ? 'challenger' : 'opponent'
    return canPlay(d, role, playOf(d.id, user.id), nowMs)
  })
  const waitingForOther = duels.filter(
    (d) => d.status === 'open' && d.challenger_id === user.id && !!playOf(d.id, user.id)?.finished_at,
  )
  const resultSince = nowMs - DUEL_RESULT_CARD_DAYS * 86_400_000
  const newResults = finished.filter((d) => {
    const mine = playOf(d.id, user.id)
    return !!mine?.finished_at && !mine.result_seen_at && !!d.finished_at && Date.parse(d.finished_at) >= resultSince
  })

  const body: DuelOverview = {
    record: buildRecord(finished, user.id),
    waiting_for_me: waitingForMe.map(card),
    waiting_for_other: waitingForOther.map(card),
    new_results: newResults.map(card),
    recent: recentBase.map((r) => ({
      ...r,
      name: names.get(r.user_id) ?? 'Unbekannt',
      open_duel_id:
        duels.find((d) => d.status !== 'finished' && d.challenger_id === user.id && d.opponent_id === r.user_id)?.id ??
        null,
    })),
  }
  return NextResponse.json(body)
}

/**
 * POST /api/duell (PROJ-159) — Duell anlegen: Fach wählen, optional direkt
 * gegen eine Person (Revanche, „Zuletzt gespielt“). Danach spielt der
 * Herausforderer seine Runde über /api/duell/[id]/frage.
 */
export async function POST(request: Request) {
  const { supabase, user, isStudent, denied } = await requirePlayer()
  if (denied) return denied
  if (!isStudent) return studentsOnly()

  const json = await readJson(request)
  if (!json.ok) return json.res
  const parsed = DuelCreateRequestSchema.safeParse(json.body)
  if (!parsed.success) return badRequest(parsed.error.flatten())
  const { subject_id, opponent_id } = parsed.data

  const department = await getDepartmentOfUser(supabase, user.id)
  if (!department) return NextResponse.json({ error: 'Kein Bereich gefunden' }, { status: 500 })
  const subjectIds = await getDepartmentSubjectIds(department.id)
  if (!subjectIds.includes(subject_id)) {
    return NextResponse.json({ error: 'Dieses Fach gehört nicht zu deinem Bereich' }, { status: 400 })
  }

  const service = createServiceClient()

  const { count: running, error: runningError } = await service
    .from('duels')
    .select('id', { count: 'exact', head: true })
    .eq('challenger_id', user.id)
    .neq('status', 'finished')
  if (runningError) {
    console.error('[POST /api/duell] running:', runningError)
    return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
  }
  if ((running ?? 0) >= DUEL_MAX_RUNNING_AS_CHALLENGER) {
    return NextResponse.json(
      { error: `Du hast schon ${DUEL_MAX_RUNNING_AS_CHALLENGER} laufende Duelle. Warte, bis eins beendet ist.` },
      { status: 429 },
    )
  }

  if (opponent_id) {
    if (opponent_id === user.id) return NextResponse.json({ error: 'Du kannst dich nicht selbst herausfordern' }, { status: 400 })
    const opponent = (await loadProfiles(service, [opponent_id])).get(opponent_id)
    if (!opponent || opponent.role !== 'student') {
      return NextResponse.json({ error: 'Diese Person kann nicht herausgefordert werden' }, { status: 404 })
    }
    const opponentDepartment = await getDepartmentOfUser(service, opponent_id)
    if (opponentDepartment?.id !== department.id) {
      return NextResponse.json({ error: 'Diese Person ist in einem anderen Bereich' }, { status: 403 })
    }
    // Direkt nur, wer in den letzten 30 Tagen gegen mich gespielt hat (Revanche,
    // „Zuletzt gespielt“). Alle anderen Wege gehen über den Einladungslink (BUG-1).
    const playedBefore = await hasRecentDuel(service, user.id, opponent_id, Date.now())
    if (playedBefore === null) {
      return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
    }
    if (!playedBefore) {
      return NextResponse.json(
        { error: 'Direkt herausfordern kannst du nur, wen du in den letzten 30 Tagen im Duell hattest. Schick sonst einen Link.' },
        { status: 403 },
      )
    }
    if ((await loadBannedIds(service, [opponent_id])).has(opponent_id)) {
      return NextResponse.json({ error: 'Diese Person kann nicht herausgefordert werden' }, { status: 404 })
    }
  }

  const questions = await pickDuelQuestions(supabase, service, user.id, subject_id)
  if (!questions) return NextResponse.json({ error: 'Zu wenige Fragen für ein Duell' }, { status: 409 })

  const { data: created, error: createError } = await service
    .from('duels')
    .insert({
      department_id: department.id,
      subject_id,
      challenger_id: user.id,
      opponent_id: opponent_id ?? null,
      invite_code: newInviteCode(),
      questions,
    })
    .select('id')
    .single()
  if (createError || !created) {
    if (createError?.code === '23505') {
      return NextResponse.json({ error: 'Gegen diese Person läuft schon ein Duell von dir' }, { status: 409 })
    }
    console.error('[POST /api/duell] insert:', createError)
    return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
  }

  const playRows = [
    { duel_id: created.id, user_id: user.id, role: 'challenger' },
    ...(opponent_id ? [{ duel_id: created.id, user_id: opponent_id, role: 'opponent' }] : []),
  ]
  const { error: playError } = await service.from('duel_plays').insert(playRows)
  if (playError) {
    console.error('[POST /api/duell] plays:', playError)
    await service.from('duels').delete().eq('id', created.id)
    return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
  }

  return NextResponse.json({ duel_id: created.id }, { status: 201 })
}
