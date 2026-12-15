import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { getDepartmentOfUser, getDepartmentSubjectIds } from '@/lib/departments-server'
import { currencyWord } from '@/lib/stat-format'
import { getLevelFromXp } from '@/lib/xp-utils'
import { duelName } from '@/lib/display-name'
import {
  DUEL_MAX_RANDOM_RUNNING,
  DUEL_MAX_RUNNING_AS_CHALLENGER,
  DUEL_RESULT_CARD_DAYS,
  DuelCreateRequestSchema,
  type DuelCreateResponse,
  type DuelMatchKind,
  buildRecent,
  buildRecord,
  canPlay,
  needsAccept,
  stakeBlockedReason,
  type DuelCard,
  type DuelOverview,
  type DuelPlayRow,
  type DuelRow,
} from '@/lib/duell'
import {
  DUEL_COLS,
  acceptsChallenges,
  checkDirectOpponent,
  findRandomOpponent,
  isDuelLoadError,
  loadBannedIds,
  loadPlays,
  loadProfiles,
  loadSubjects,
  loadOpenChallenges,
  loadStakeFunds,
  newInviteCode,
  payStake,
  pickDuelQuestions,
  settleDueForUser,
  stakePayError,
} from '@/lib/duell-server'
import { badRequest, readJson, requirePlayer, studentsOnly } from './helpers'

/**
 * GET /api/duell (PROJ-159) — Übersicht: wartet auf dich, wartet auf Gegner,
 * neue Ergebnisse, zuletzt gespielt, Bilanz. Rechnet vorher Fälliges ab.
 */
export async function GET() {
  const { supabase, user, denied } = await requirePlayer()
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

  const department = await getDepartmentOfUser(supabase, user.id)
  const [profiles, subjects, openChallenges] = await Promise.all([
    loadProfiles(service, [...duels.map(otherOf), ...recentBase.map((r) => r.user_id)].filter((x): x is string => !!x)),
    loadSubjects(service, duels.map((d) => d.subject_id)),
    department ? loadOpenChallenges(service, department.id, user.id, nowMs) : Promise.resolve([]),
  ])
  const names = new Map([...profiles].map(([id, p]) => [id, duelName(p)]))

  const card = (d: DuelRow): DuelCard => {
    const other = otherOf(d)
    const mine = playOf(d.id, user.id)
    const subject = d.subject_id ? subjects.get(d.subject_id) : undefined
    const role = d.challenger_id === user.id ? 'challenger' : 'opponent'
    return {
      id: d.id,
      match_kind: d.match_kind ?? 'link',
      role,
      other: { id: other, name: other ? names.get(other) ?? null : null },
      subject_code: subject?.code ?? null,
      subject_name: subject?.name ?? null,
      deadline_at: d.deadline_at,
      my_points: mine?.finished_at ? mine.points : null,
      invite_code: d.challenger_id === user.id && !d.opponent_id && d.status === 'open' ? d.invite_code : null,
      outcome: mine?.outcome ?? null,
      stake: d.stake ?? 0,
      needs_accept: d.status === 'open' && needsAccept(d, role),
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
      accepts_challenges: acceptsChallenges(profiles.get(r.user_id)),
    })),
    open_challenges_count: openChallenges?.length ?? 0,
  }
  return NextResponse.json(body)
}

async function countRunning(
  service: ReturnType<typeof createServiceClient>,
  userId: string,
  kind?: DuelMatchKind,
): Promise<number | null> {
  let query = service
    .from('duels')
    .select('id', { count: 'exact', head: true })
    .eq('challenger_id', userId)
    .neq('status', 'finished')
  if (kind) query = query.eq('match_kind', kind)
  const { count, error } = await query
  if (error) {
    console.error('[POST /api/duell] running:', error)
    return null
  }
  return count ?? 0
}

const CREATE_FAILED = 'Duell konnte nicht angelegt werden'
const NOBODY_FREE_MESSAGE = 'Gerade ist niemand frei. Deine offene Herausforderung steht schon für alle.'
const RUNNING_LIMIT_MESSAGE = `Du hast schon ${DUEL_MAX_RUNNING_AS_CHALLENGER} laufende Duelle. Warte, bis eins beendet ist.`
const RANDOM_LIMIT_MESSAGE = `Du hast schon ${DUEL_MAX_RANDOM_RUNNING} Zufalls-Duelle laufen. Warte, bis eins beendet ist.`

const OPEN_LIMIT_MESSAGE = 'Du hast schon eine offene Herausforderung. Warte, bis sie jemand annimmt oder sie abläuft.'

/**
 * POST /api/duell (PROJ-159, PROJ-160) — Duell anlegen. Wege zum Gegner:
 *   opponent_id → direkt (Revanche, Zuletzt gespielt, Rangliste, Gegner suchen)
 *   mode=random → Zufallsgegner; ist niemand frei, wird eine offene Herausforderung daraus
 *   mode=open   → offene Herausforderung für den ganzen Bereich
 *   sonst       → Einladungslink
 * Danach spielt der Herausforderer seine Runde über /api/duell/[id]/frage.
 */
export async function POST(request: Request) {
  const { supabase, user, isStudent, denied } = await requirePlayer()
  if (denied) return denied
  if (!isStudent) return studentsOnly()

  const json = await readJson(request)
  if (!json.ok) return json.res
  const parsed = DuelCreateRequestSchema.safeParse(json.body)
  if (!parsed.success) return badRequest(parsed.error.flatten())
  const { subject_id, mode, stake } = parsed.data
  let opponentId: string | null = parsed.data.opponent_id ?? null

  const department = await getDepartmentOfUser(supabase, user.id)
  if (!department) return NextResponse.json({ error: 'Kein Bereich gefunden' }, { status: 500 })
  const subjectIds = await getDepartmentSubjectIds(department.id)
  if (!subjectIds.includes(subject_id)) {
    return NextResponse.json({ error: 'Dieses Fach gehört nicht zu deinem Bereich' }, { status: 400 })
  }

  const service = createServiceClient()
  const nowMs = Date.now()

  // Einsatz vorab prüfen (klare Meldung); verbindlich prüft die Datenbank beim Zahlen
  if (stake > 0) {
    const funds = await loadStakeFunds(service, user.id)
    if (!funds) return NextResponse.json({ error: CREATE_FAILED }, { status: 500 })
    const blocked = stakeBlockedReason(stake, funds.balance, funds.held, currencyWord(department.currencyName))
    if (blocked) return NextResponse.json({ error: blocked }, { status: funds.balance < stake ? 402 : 409 })
  }

  const running = await countRunning(service, user.id)
  if (running === null) return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
  if (running >= DUEL_MAX_RUNNING_AS_CHALLENGER) {
    return NextResponse.json({ error: RUNNING_LIMIT_MESSAGE }, { status: 429 })
  }

  let kind: DuelMatchKind = opponentId ? 'direct' : mode ?? 'link'
  let fellBack = false
  let opponentName: string | null = null

  if (opponentId) {
    const problem = await checkDirectOpponent(service, user.id, department.id, opponentId)
    if (problem) return NextResponse.json({ error: problem.message }, { status: problem.status })
  }

  if (kind === 'random') {
    const runningRandom = await countRunning(service, user.id, 'random')
    if (runningRandom === null) return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
    if (runningRandom >= DUEL_MAX_RANDOM_RUNNING) {
      return NextResponse.json({ error: RANDOM_LIMIT_MESSAGE }, { status: 429 })
    }
    const me = (await loadProfiles(service, [user.id])).get(user.id)
    // Mit Einsatz nur Gegner, die ihn auch zahlen können (sonst offene Herausforderung)
    const found = await findRandomOpponent(
      service,
      user.id,
      department.id,
      getLevelFromXp(me?.total_xp ?? 0),
      nowMs,
      Math.random,
      stake,
    )
    if (found === undefined) return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
    if (found) {
      opponentId = found.id
      opponentName = duelName(found)
    } else {
      kind = 'open'
      fellBack = true
    }
  } else if (opponentId) {
    const p = (await loadProfiles(service, [opponentId])).get(opponentId)
    opponentName = p ? duelName(p) : null
  }

  if (kind === 'open') {
    const runningOpen = await countOpenUnclaimed(service, user.id)
    if (runningOpen === null) return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
    if (runningOpen > 0) {
      return NextResponse.json({ error: fellBack ? NOBODY_FREE_MESSAGE : OPEN_LIMIT_MESSAGE }, { status: 409 })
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
      opponent_id: opponentId,
      invite_code: newInviteCode(),
      questions,
      match_kind: kind,
      stake,
    })
    .select('id')
    .single()
  if (createError || !created) {
    if (createError?.code === '23505') {
      return NextResponse.json(
        {
          error:
            kind !== 'open'
              ? 'Gegen diese Person läuft schon ein Duell von dir'
              : fellBack
                ? NOBODY_FREE_MESSAGE
                : OPEN_LIMIT_MESSAGE,
        },
        { status: 409 },
      )
    }
    console.error('[POST /api/duell] insert:', createError)
    return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
  }

  // Gleichzeitige Anfragen kommen alle an der Prüfung oben vorbei: nach dem
  // Anlegen noch einmal zählen und das eigene Duell zurücknehmen (BUG-6).
  const overLimit = await limitExceeded(service, user.id, kind)
  if (overLimit) {
    await service.from('duels').delete().eq('id', created.id)
    return NextResponse.json({ error: overLimit.message }, { status: overLimit.status })
  }

  const playRows = [
    { duel_id: created.id, user_id: user.id, role: 'challenger' },
    ...(opponentId ? [{ duel_id: created.id, user_id: opponentId, role: 'opponent' }] : []),
  ]
  const { error: playError } = await service.from('duel_plays').insert(playRows)
  if (playError) {
    console.error('[POST /api/duell] plays:', playError)
    await service.from('duels').delete().eq('id', created.id)
    return NextResponse.json({ error: 'Duell konnte nicht angelegt werden' }, { status: 500 })
  }

  // Einsatz abziehen und festhalten (Münzstand, Grenzen und Abzug in einem Schritt)
  if (stake > 0) {
    const paid = await payStake(service, created.id, user.id)
    const problem = stakePayError(paid, currencyWord(department.currencyName))
    if (problem) {
      await service.from('duels').delete().eq('id', created.id)
      return NextResponse.json({ error: problem.message }, { status: problem.status })
    }
  }

  const body: DuelCreateResponse = {
    duel_id: created.id,
    match_kind: kind,
    fell_back_to_open: fellBack,
    opponent_name: opponentName,
  }
  return NextResponse.json(body, { status: 201 })
}

async function limitExceeded(
  service: ReturnType<typeof createServiceClient>,
  userId: string,
  kind: DuelMatchKind,
): Promise<{ status: number; message: string } | null> {
  const [all, random] = await Promise.all([
    countRunning(service, userId),
    kind === 'random' ? countRunning(service, userId, 'random') : Promise.resolve(0),
  ])
  if (all === null || random === null) return { status: 500, message: CREATE_FAILED }
  if (all > DUEL_MAX_RUNNING_AS_CHALLENGER) return { status: 429, message: RUNNING_LIMIT_MESSAGE }
  if (random > DUEL_MAX_RANDOM_RUNNING) return { status: 429, message: RANDOM_LIMIT_MESSAGE }
  return null
}

/** Offene Herausforderungen, die ich gestellt habe und die noch niemand angenommen hat */
async function countOpenUnclaimed(service: ReturnType<typeof createServiceClient>, userId: string): Promise<number | null> {
  const { count, error } = await service
    .from('duels')
    .select('id', { count: 'exact', head: true })
    .eq('challenger_id', userId)
    .eq('match_kind', 'open')
    .neq('status', 'finished')
    .is('opponent_id', null)
  if (error) {
    console.error('[POST /api/duell] open:', error)
    return null
  }
  return count ?? 0
}
