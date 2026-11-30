import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  AUDIT_ACTIONS,
  AUDIT_OBJECTS,
  CONTENT_AUDIT,
  UNKNOWN_ACTION_LABEL,
  auditActionLabel,
  auditObjectLabel,
  isAuditAction,
} from './audit-words'
import { CONTENT_TYPES } from './content-history'
import { USER_ACTION_LABEL } from './user-detail'

/**
 * PROJ-139 (B79): Was die App selbst schreibt, prüft schon der Build (der Typ
 * von `AuditEntry`). Was die Datenbank schreibt, prüft dieser Test gegen die
 * Migrationen. Schlägt er fehl: das Wort in `audit-words.ts` ergänzen.
 */
const MIGRATIONS = join(process.cwd(), 'supabase/migrations')
const sql = readdirSync(MIGRATIONS)
  .filter((f) => f.endsWith('.sql') && !f.endsWith('_down.sql'))
  .map((f) => readFileSync(join(MIGRATIONS, f), 'utf8').replace(/--.*$/gm, ''))
  .join('\n')

/** Alle Anweisungen, die ins Protokoll schreiben, jeweils bis zum Semikolon */
const writes = [
  ...(sql.match(/insert\s+into\s+(?:public\.)?admin_audit_log[^;]*;/gi) ?? []),
  ...(sql.match(/perform\s+abw_protokoll\([^;]*;/gi) ?? []),
]
const quoted = writes.flatMap((w) => [...w.matchAll(/'([a-z_]+(?:\.[a-z_]+)?)'/g)].map((m) => m[1]))
const actions = [...new Set(quoted.filter((v) => /^[a-z_]+\.[a-z_]+$/.test(v)))]

describe('Wörterliste des Änderungsprotokolls', () => {
  it('findet die Schreibstellen in den Migrationen (sonst prüft der Test nichts)', () => {
    expect(actions).toEqual(
      expect.arrayContaining(['forum.hide', 'forum.unhide', 'graded_assessment.auto_close', 'abwesenheit.storno', 'user.vertretungsplaner']),
    )
  })

  it.each(actions)('Datenbank-Aktion %s hat eine deutsche Bezeichnung', (action) => {
    expect(isAuditAction(action)).toBe(true)
  })

  it.each(['abwesenheit', 'forum_post', 'forum_reply', 'user', 'graded_assessment'])(
    'Datenbank-Objekt %s steht in den Migrationen und in der Liste',
    (type) => {
      expect(quoted).toContain(type)
      expect(AUDIT_OBJECTS).toHaveProperty(type)
    },
  )

  it('nur die Schreibhilfe schreibt aus der App ins Protokoll (sonst greift der Typ nicht)', () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [join(dir, e.name)] : [],
      )
    const direct = files(join(process.cwd(), 'src')).filter((f) =>
      /from\(\s*'admin_audit_log'\s*\)\s*\.(insert|upsert)/.test(readFileSync(f, 'utf8')),
    )
    expect(direct.map((f) => f.slice(f.indexOf('src/')))).toEqual(['src/app/api/admin/_lib/auth.ts'])
  })

  it('kennt zu jeder Inhaltsart Wiederherstellen und Papierkorb', () => {
    for (const type of CONTENT_TYPES) {
      for (const code of Object.values(CONTENT_AUDIT[type])) {
        expect(code.startsWith(`${type}.`)).toBe(true)
        expect(isAuditAction(code)).toBe(true)
      }
    }
  })

  it('hat für jede Aktion eine eigene Bezeichnung, damit der Filter eindeutig ist', () => {
    const labels = Object.values(AUDIT_ACTIONS)
    expect(new Set(labels).size).toBe(labels.length)
  })

  it('deckt auch die Aktionen der Nutzer-Detailseite ab', () => {
    for (const code of Object.keys(USER_ACTION_LABEL)) expect(isAuditAction(code)).toBe(true)
  })

  it('zeigt Unbekanntes als „Sonstige Änderung“, nie den Rohcode', () => {
    expect(auditActionLabel('foo.bar')).toBe(UNKNOWN_ACTION_LABEL)
    expect(auditActionLabel('constructor')).toBe(UNKNOWN_ACTION_LABEL)
    expect(auditActionLabel('user.promote')).toBe('Rolle hochgestuft')
    expect(auditObjectLabel('foo')).toBe('Sonstiges')
  })
})
