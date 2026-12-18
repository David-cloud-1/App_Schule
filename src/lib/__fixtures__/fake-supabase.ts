import { randomUUID } from 'node:crypto'
/**
 * PROJ-159: kleine Supabase-Attrappe im Speicher für die Duell-Schnittstellen-Tests.
 * Kann genau das, was die Duell-Wege benutzen: select/insert/update/upsert/delete
 * mit eq, neq, is, gt, gte, in, or (nur „a.eq.x,b.eq.y“), order, limit, range,
 * single/maybeSingle, Zählen mit head – und rpc über eine eigene Funktion.
 */
type Row = Record<string, unknown>
type Filter = (r: Row) => boolean

export interface FakeDb {
  tables: Record<string, Row[]>
  rpc: (name: string, args: Record<string, unknown>) => { data: unknown; error: unknown }
  /** Eindeutigkeit je Tabelle (Spaltenlisten), um 23505 nachzubilden */
  unique: Record<string, ((r: Row) => string | null)[]>
}

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T

export function createFakeClient(db: FakeDb) {
  function from(table: string) {
    const filters: Filter[] = []
    let mode: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select'
    let payload: Row | Row[] | null = null
    let countOnly = false
    let limit: number | null = null
    let order: { col: string; asc: boolean } | null = null
    let returning = false
    let upsertOpts: { onConflict?: string; ignoreDuplicates?: boolean } = {}

    const rows = () => (db.tables[table] ??= [])

    function violates(candidate: Row, ignore?: Row): boolean {
      for (const key of db.unique[table] ?? []) {
        const k = key(candidate)
        if (k === null) continue
        if (rows().some((r) => r !== ignore && key(r) === k)) return true
      }
      return false
    }

    function run(): { data: unknown; error: unknown; count?: number } {
      const match = (r: Row) => filters.every((f) => f(r))
      if (mode === 'insert' || mode === 'upsert') {
        const list = (Array.isArray(payload) ? payload : [payload]) as Row[]
        const inserted: Row[] = []
        for (const raw of list) {
          const row: Row = { ...raw }
          if (mode === 'upsert' && upsertOpts.onConflict) {
            const cols = upsertOpts.onConflict.split(',')
            const existing = rows().find((r) => cols.every((c) => r[c] === row[c]))
            if (existing) {
              if (!upsertOpts.ignoreDuplicates) Object.assign(existing, row)
              continue
            }
          }
          if (table === 'betrieb_besuche') {
            // Standardwerte wie in der Datenbank (PROJ-162)
            row.reaktion ??= null
            row.erster_besuch_at ??= new Date().toISOString()
          }
          if (table === 'duels') {
            row.id ??= randomUUID()
            row.status ??= 'preparing'
            row.end_kind ??= null
            row.winner_id ??= null
            row.created_at ??= new Date().toISOString()
            for (const c of ['open_at', 'deadline_at', 'accepted_at', 'finished_at']) row[c] ??= null
            // PROJ-161: Einsatz
            row.stake ??= 0
            for (const c of ['challenger_paid', 'opponent_paid', 'stake_settled']) row[c] ??= false
          }
          if (table === 'duel_plays') {
            Object.assign(row, {
              answers: [],
              current_index: 0,
              served_at: null,
              started_at: null,
              finished_at: null,
              points: null,
              version: 0,
              outcome: null,
              reward_status: 'pending',
              reward_day: null,
              xp_awarded: 0,
              coins_awarded: 0,
              result_seen_at: null,
              ...row,
            })
          }
          if (violates(row)) return { data: null, error: { code: '23505', message: 'duplicate key' } }
          rows().push(row)
          inserted.push(row)
        }
        return { data: returning ? clone(Array.isArray(payload) ? inserted : inserted[0]) : null, error: null }
      }
      if (mode === 'update') {
        const hit = rows().filter(match)
        for (const r of hit) {
          const next = { ...r, ...(payload as Row) }
          if (violates(next, r)) return { data: null, error: { code: '23505', message: 'duplicate key' } }
        }
        for (const r of hit) Object.assign(r, payload as Row)
        return { data: returning ? clone(hit) : null, error: null }
      }
      if (mode === 'delete') {
        db.tables[table] = rows().filter((r) => !match(r))
        return { data: null, error: null }
      }
      let out = rows().filter(match)
      if (order) {
        const { col, asc } = order
        out = [...out].sort((a, b) => String(a[col]).localeCompare(String(b[col])) * (asc ? 1 : -1))
      }
      if (countOnly) return { data: null, error: null, count: out.length }
      if (limit !== null) out = out.slice(0, limit)
      return { data: clone(out), error: null }
    }

    const chain: Record<string, unknown> = {
      select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
        if (mode === 'select' && opts?.head) countOnly = true
        if (mode !== 'select') returning = true
        return chain
      },
      insert: (p: Row | Row[]) => ((mode = 'insert'), (payload = p), chain),
      upsert: (p: Row, o: typeof upsertOpts = {}) => ((mode = 'upsert'), (payload = p), (upsertOpts = o), chain),
      update: (p: Row) => ((mode = 'update'), (payload = p), chain),
      delete: () => ((mode = 'delete'), chain),
      eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), chain),
      neq: (c: string, v: unknown) => (filters.push((r) => r[c] !== v), chain),
      is: (c: string, v: unknown) => (filters.push((r) => (r[c] ?? null) === v), chain),
      gt: (c: string, v: string) => (filters.push((r) => r[c] !== null && String(r[c]) > v), chain),
      gte: (c: string, v: string) => (filters.push((r) => r[c] !== null && String(r[c]) >= v), chain),
      lt: (c: string, v: string) => (filters.push((r) => r[c] !== null && String(r[c]) < v), chain),
      in: (c: string, vs: unknown[]) => (filters.push((r) => vs.includes(r[c])), chain),
      or: (expr: string) => {
        const parts = expr.split(',').map((p) => {
          const [col, op, val] = p.split('.')
          if (op !== 'eq') throw new Error(`fake or: ${p}`)
          return (r: Row) => r[col] === val
        })
        filters.push((r) => parts.some((f) => f(r)))
        return chain
      },
      order: (col: string, o?: { ascending?: boolean }) => ((order = { col, asc: o?.ascending ?? true }), chain),
      limit: (n: number) => ((limit = n), chain),
      range: (a: number, b: number) => {
        const res = run()
        const data = Array.isArray(res.data) ? (res.data as Row[]).slice(a, b + 1) : res.data
        return Promise.resolve({ ...res, data })
      },
      single: () => {
        const res = run()
        const data = Array.isArray(res.data) ? (res.data as Row[])[0] ?? null : res.data
        return Promise.resolve({ ...res, data, error: res.error ?? (data ? null : { message: 'no rows' }) })
      },
      maybeSingle: () => {
        const res = run()
        const data = Array.isArray(res.data) ? (res.data as Row[])[0] ?? null : res.data
        return Promise.resolve({ ...res, data })
      },
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => {
        try {
          return Promise.resolve(run()).then(resolve, reject)
        } catch (err) {
          return Promise.reject(err).then(resolve, reject)
        }
      },
    }
    return chain
  }

  return {
    from,
    rpc: (name: string, args: Record<string, unknown>) => Promise.resolve(db.rpc(name, args)),
  }
}
