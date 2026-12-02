// PROJ-141: Ein Baustein je Inhaltsgruppe der Schnellsuche. Jeder liest mit der Anmeldung der
// Person (Zeilenschutz der Datenbank) und setzt dieselben Zusatzbedingungen wie die Listenseite
// der Gruppe: Papierkorb nie, Materialien nur eigene, Regal nur freigegebene, private
// Nachweis-Fragen nur für den Super-Admin, Nutzer wie in der Nutzerliste.
// Fehlermeldungen nennen den Suchtext nie.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { SuchGruppe, SuchGruppeId, SuchTreffer } from '@/lib/schnellsuche'
import {
  ausschnitt,
  codeForm,
  KANDIDATEN,
  kurz,
  laengstesWort,
  nachRang,
  passtAlle,
  TREFFER_JE_GRUPPE,
  wortFilter,
  type SuchWort,
} from '@/lib/schnellsuche-server'
import { ANSWER_MATCH_LIMIT } from '@/lib/question-search'
import { ABLAUF_TABELLE } from '@/lib/werkzeugkiste-server'
import { LISTEN_SPALTEN, zeileZuMaterial, type ListenZeile } from '@/lib/werkzeugkiste-materialien-server'
import { ablaufHref, findeWerkzeug, WERKZEUGKISTE_HREF } from '@/lib/werkzeugkiste'
import { FORUM_CATEGORY_LABEL, type ForumCategory } from '@/lib/forum'
import { CHECKLISTEN_LISTEN } from '@/lib/checklisten/listen'
import { checklisteHref } from '@/lib/checklisten/liste'
import { SCHULRECHT_HREF } from '@/lib/schulrecht'
import verzeichnis from '@/lib/schulrecht-verzeichnis.json'

export interface SuchKontext {
  /** Client mit der Anmeldung der Person (Zeilenschutz gilt) */
  supabase: SupabaseClient
  /** Server-Client nur für die Nutzer-Funktion */
  service: () => SupabaseClient
  userId: string
  isSuperAdmin: boolean
  /** Bereiche der bereichsgebundenen Gruppen; `null` = alle Bereiche */
  bereiche: string[] | null
  bereichName: Map<string, string>
  /** Gesäuberter Suchtext (für die Länge der Nutzer-Regel) */
  text: string
  woerter: SuchWort[]
}

export type GruppenSuche = (ctx: SuchKontext) => Promise<SuchGruppe>

/** Nutzer erst ab 3 Zeichen (A1) */
export const NUTZER_MIN_ZEICHEN = 3

/** Gruppen, deren Inhalte einem Bereich gehören (E3); die übrigen sind bereichsfrei */
export const BEREICHS_GRUPPEN: readonly SuchGruppeId[] = ['faecher', 'fragen', 'nachweise', 'pruefungen', 'nutzer']

class SuchFehler extends Error {}

function pruefe<T>(antwort: { data: T | null; error: unknown; count?: number | null }, gruppe: string) {
  if (antwort.error) throw new SuchFehler(`Gruppe ${gruppe} konnte nicht gelesen werden`)
  return antwort
}

/** „Spedition · …“ nur in „Alle Bereiche“ */
function mitBereich(ctx: SuchKontext, departmentId: string | null | undefined, rest: string): string {
  if (ctx.bereiche || !departmentId) return rest
  const name = ctx.bereichName.get(departmentId)
  return name ? (rest ? `${name} · ${rest}` : name) : rest
}

function gruppe(id: SuchGruppeId, treffer: SuchTreffer[], gesamt: number): SuchGruppe {
  return { id, treffer: treffer.slice(0, TREFFER_JE_GRUPPE), gesamt: Math.max(gesamt, treffer.length) }
}

const q = (s: string) => encodeURIComponent(s)

// ── Fächer und Themen ───────────────────────────────────────────────────────

type FachZeile = { id: string; name: string; code: string | null; is_active: boolean | null; department_id: string | null }
type ThemaZeile = { id: string; name: string; subject_id: string; subjects: { code: string | null; name: string; department_id: string | null } | null }

export const sucheFaecher: GruppenSuche = async (ctx) => {
  let faecher = ctx.supabase
    .from('subjects')
    .select('id, name, code, is_active, department_id', { count: 'exact' })
    .is('deleted_at', null)
  if (ctx.bereiche) faecher = faecher.in('department_id', ctx.bereiche)
  for (const w of ctx.woerter) faecher = faecher.or(wortFilter(['name', 'code'], w))

  let themen = ctx.supabase
    .from('topics')
    .select('id, name, subject_id, subjects!inner(code, name, department_id, deleted_at)', { count: 'exact' })
    .is('deleted_at', null)
    .is('subjects.deleted_at', null)
  if (ctx.bereiche) themen = themen.in('subjects.department_id', ctx.bereiche)
  for (const w of ctx.woerter) themen = themen.or(wortFilter(['name'], w))

  const [f, t] = await Promise.all([
    faecher.order('name').limit(KANDIDATEN),
    themen.order('name').limit(KANDIDATEN),
  ])
  pruefe(f, 'faecher')
  pruefe(t, 'themen')

  const treffer: SuchTreffer[] = [
    ...((f.data ?? []) as FachZeile[]).map((s) => ({
      id: `fach:${s.id}`,
      titel: s.code && s.code !== s.name ? `${s.name} (${s.code})` : s.name,
      herkunft: mitBereich(ctx, s.department_id, 'Fach'),
      ziel: `/admin/inhalte?fach=${q(s.id)}`,
      ...(s.is_active === false ? { ausgeblendet: true } : {}),
    })),
    ...((t.data ?? []) as unknown as ThemaZeile[]).map((th) => ({
      id: `thema:${th.id}`,
      titel: th.name,
      herkunft: mitBereich(ctx, th.subjects?.department_id, th.subjects?.code || th.subjects?.name || 'Thema'),
      ziel: `/admin/inhalte?fach=${q(th.subject_id)}&thema=${q(th.id)}`,
    })),
  ]
  return gruppe('faecher', nachRang(treffer, (x) => x.titel, ctx.woerter), (f.count ?? 0) + (t.count ?? 0))
}

// ── Fragen ──────────────────────────────────────────────────────────────────

type FrageZeile = {
  id: string
  question_text: string
  is_active: boolean
  topic_id: string | null
  topics: { id: string; name: string; subject_id: string } | null
  answer_options: { option_text: string }[] | null
  question_subjects: { subjects: { id: string; code: string | null; name: string; department_id: string | null; deleted_at: string | null } | null }[] | null
}

export const sucheFragen: GruppenSuche = async (ctx) => {
  // Je Wort: Fragen mit passender Antwort (wie die Fragenliste, PROJ-131)
  const antwortIds = await Promise.all(
    ctx.woerter.map(async (w) => {
      let a = ctx.supabase
        .from('answer_options')
        .select('question_id, questions!inner(deleted_at, question_subjects!inner(subjects!inner(department_id)))')
        .or(wortFilter(['option_text'], w))
        .is('questions.deleted_at', null)
        .limit(ANSWER_MATCH_LIMIT)
      if (ctx.bereiche) a = a.in('questions.question_subjects.subjects.department_id', ctx.bereiche)
      const r = pruefe(await a, 'fragen')
      return [...new Set(((r.data ?? []) as unknown as { question_id: string }[]).map((z) => z.question_id))]
    }),
  )

  let fragen = ctx.supabase
    .from('questions')
    .select(
      'id, question_text, is_active, topic_id, topics ( id, name, subject_id ), answer_options ( option_text ), question_subjects ( subjects ( id, code, name, department_id, deleted_at ) ), qs_filter:question_subjects!inner ( subject_id, subjects!inner ( department_id ) )',
      { count: 'exact' },
    )
    .is('deleted_at', null)
    .is('qs_filter.subjects.deleted_at', null)
  if (ctx.bereiche) fragen = fragen.in('qs_filter.subjects.department_id', ctx.bereiche)
  // Private Nachweis-Fragen (PROJ-46) zeigt die Fragenverwaltung nur dem Super-Admin
  if (!ctx.isSuperAdmin) fragen = fragen.eq('is_private', false)
  ctx.woerter.forEach((w, i) => {
    const ids = antwortIds[i]
    fragen = fragen.or(wortFilter(['question_text'], w, ids.length > 0 ? [`id.in.(${ids.join(',')})`] : []))
  })

  const r = pruefe(await fragen.order('created_at', { ascending: false }).order('id').limit(KANDIDATEN), 'fragen')
  const treffer = ((r.data ?? []) as unknown as FrageZeile[]).map((z): SuchTreffer => {
    const faecher = (z.question_subjects ?? []).map((qs) => qs.subjects).filter((s): s is NonNullable<typeof s> => !!s && !s.deleted_at)
    // Ziel ist das Thema der Frage, sonst das (erste) Fach
    const fach = faecher.find((s) => s.id === z.topics?.subject_id) ?? faecher[0] ?? null
    const thema = z.topics && fach && z.topics.subject_id === fach.id ? z.topics : null
    const params = new URLSearchParams()
    if (fach) params.set('fach', fach.id)
    if (thema) params.set('thema', thema.id)
    params.set('frage', z.id)
    // Fundstelle: im Fragetext, sonst in der ersten passenden Antwort
    const imText = passtAlle(z.question_text, ctx.woerter)
    const antwort = imText ? null : (z.answer_options ?? []).find((a) => ctx.woerter.some((w) => passtAlle(a.option_text, [w])))
    const herkunft = [fach?.code || fach?.name, thema?.name].filter(Boolean).join(' › ')
    return {
      id: z.id,
      titel: kurz(z.question_text),
      ...(antwort ? { ausschnitt: `Antwort: ${ausschnitt(antwort.option_text, ctx.woerter)}` } : {}),
      herkunft: mitBereich(ctx, fach?.department_id, herkunft),
      ziel: `/admin/inhalte?${params.toString()}`,
      ...(z.is_active === false ? { ausgeblendet: true } : {}),
    }
  })
  return gruppe('fragen', nachRang(treffer, (x) => x.titel, ctx.woerter), r.count ?? 0)
}

// ── Leistungsnachweise ──────────────────────────────────────────────────────

type NachweisZeile = {
  id: string
  title: string
  class_name: string | null
  status: 'draft' | 'open' | 'closed'
  results_released_at: string | null
  department_id: string | null
}

export function nachweisStatus(z: Pick<NachweisZeile, 'status' | 'results_released_at'>): string {
  if (z.status === 'draft') return 'Entwurf'
  if (z.status === 'open') return 'Offen'
  return z.results_released_at ? 'Ergebnisse freigegeben' : 'Geschlossen'
}

export const sucheNachweise: GruppenSuche = async (ctx) => {
  // Sichtbarkeit (eigene, im Bereich geteilte) regelt die Zeilenregel can_view_assessment
  let n = ctx.supabase
    .from('graded_assessments')
    .select('id, title, class_name, status, results_released_at, department_id', { count: 'exact' })
  if (ctx.bereiche) n = n.in('department_id', ctx.bereiche)
  for (const w of ctx.woerter) {
    const code = codeForm(w)
    n = n.or(wortFilter(['title', 'class_name', 'access_code'], w, code ? [`access_code.ilike.${JSON.stringify(`%${code}%`)}`] : []))
  }
  const r = pruefe(await n.order('created_at', { ascending: false }).limit(KANDIDATEN), 'nachweise')
  // Nur Titel, Klasse und Stand – nie Noten oder Namen von Azubis
  const treffer = ((r.data ?? []) as NachweisZeile[]).map((z) => ({
    id: z.id,
    titel: z.title,
    herkunft: mitBereich(ctx, z.department_id, [z.class_name || 'Ohne Klasse', nachweisStatus(z)].join(' · ')),
    ziel: `/admin/leistungsnachweise/${q(z.id)}`,
  }))
  return gruppe('nachweise', nachRang(treffer, (x) => x.titel, ctx.woerter), r.count ?? 0)
}

// ── Übungsprüfungen ─────────────────────────────────────────────────────────

export const suchePruefungen: GruppenSuche = async (ctx) => {
  let p = ctx.supabase
    .from('exam_question_sets')
    .select('id, name, part, department_id', { count: 'exact' })
    .is('deleted_at', null)
  if (ctx.bereiche) p = p.in('department_id', ctx.bereiche)
  for (const w of ctx.woerter) p = p.or(wortFilter(['name'], w))
  const r = pruefe(await p.order('name').limit(KANDIDATEN), 'pruefungen')
  const treffer = ((r.data ?? []) as { id: string; name: string; part: number; department_id: string | null }[]).map((z) => ({
    id: z.id,
    titel: z.name,
    herkunft: mitBereich(ctx, z.department_id, `Teil ${z.part}`),
    ziel: `/admin/exam-sets?set=${q(z.id)}`,
  }))
  return gruppe('pruefungen', nachRang(treffer, (x) => x.titel, ctx.woerter), r.count ?? 0)
}

// ── Materialien (nur eigene) ────────────────────────────────────────────────

export const sucheMaterialien: GruppenSuche = async (ctx) => {
  let m = ctx.supabase
    .from(ABLAUF_TABELLE)
    .select(LISTEN_SPALTEN, { count: 'exact' })
    // Wie „Meine Materialien“: nur eigene, nur eingelesene (RLS zusätzlich)
    .eq('owner_id', ctx.userId)
    .not('kennzahlen', 'is', null)
  for (const w of ctx.woerter) m = m.or(wortFilter(['titel', 'datei_name'], w))
  const r = pruefe(await m.order('updated_at', { ascending: false }).limit(KANDIDATEN), 'materialien')
  const treffer = ((r.data ?? []) as unknown as ListenZeile[]).map(zeileZuMaterial).map((mat) => {
    const werkzeug = findeWerkzeug(mat.werkzeug)?.name ?? 'Material'
    const teile = [werkzeug, mat.art === 'entwurf' ? 'Entwurf' : null, mat.skriptName && mat.skriptName !== mat.titel ? mat.skriptName : null]
    return {
      id: mat.id,
      titel: mat.titel,
      herkunft: teile.filter(Boolean).join(' · '),
      ziel: mat.art === 'entwurf' ? ablaufHref(mat.id, mat.schritt) : ablaufHref(mat.id),
    }
  })
  return gruppe('materialien', nachRang(treffer, (x) => x.titel, ctx.woerter), r.count ?? 0)
}

// ── Regal des Kollegiums ────────────────────────────────────────────────────

type RegalTreffer = {
  freigabe_id: string
  titel: string
  werkzeug: string
  fach_name: string | null
  notiz: string | null
  besitzer_name: string
  von_mir: boolean
}

export const sucheRegal: GruppenSuche = async (ctx) => {
  // Wer was sieht, entscheidet allein regal_liste. Sie kennt nur ein Suchmuster: das längste
  // Wort in jeder Schreibweise, danach müssen im Speicher alle Wörter passen.
  const wort = laengstesWort(ctx.woerter)
  if (!wort) return gruppe('regal', [], 0)
  const antworten = await Promise.all(
    wort.varianten.map((v) =>
      ctx.supabase.rpc('regal_liste', { p_suche: v, p_fach: null, p_werkzeug: null, p_sort: 'neueste', p_limit: 100, p_offset: 0 }),
    ),
  )
  const nachId = new Map<string, RegalTreffer>()
  for (const a of antworten) {
    pruefe(a, 'regal')
    for (const z of (Array.isArray(a.data) ? a.data : []) as RegalTreffer[]) nachId.set(z.freigabe_id, z)
  }
  // Eigene Freigaben stehen schon unter „Materialien“ (nicht doppelt)
  const passend = [...nachId.values()].filter((z) => !z.von_mir && passtAlle(`${z.titel} ${z.notiz ?? ''}`, ctx.woerter))
  const treffer = passend.map((z) => ({
    id: z.freigabe_id,
    titel: z.titel,
    ...(z.notiz && !passtAlle(z.titel, ctx.woerter) ? { ausschnitt: ausschnitt(z.notiz, ctx.woerter) } : {}),
    herkunft: [z.fach_name || findeWerkzeug(z.werkzeug)?.name, z.besitzer_name].filter(Boolean).join(' · '),
    ziel: `${WERKZEUGKISTE_HREF}?tab=regal&material=${q(z.freigabe_id)}`,
  }))
  return gruppe('regal', nachRang(treffer, (x) => x.titel, ctx.woerter), treffer.length)
}

// ── Lehrerzimmer ────────────────────────────────────────────────────────────

export const sucheLehrerzimmer: GruppenSuche = async (ctx) => {
  // Bereichsfrei. Gelöschte und gesperrte Beiträge nie – auch nicht für Autor/in oder Moderation
  let p = ctx.supabase
    .from('forum_posts')
    .select('id, title, category, department_id', { count: 'exact' })
    .is('deleted_at', null)
    .is('hidden_at', null)
  for (const w of ctx.woerter) p = p.or(wortFilter(['title'], w))
  const r = pruefe(await p.order('last_activity_at', { ascending: false }).limit(KANDIDATEN), 'lehrerzimmer')
  const treffer = ((r.data ?? []) as { id: string; title: string; category: ForumCategory; department_id: string | null }[]).map((z) => {
    const bereich = z.department_id ? ctx.bereichName.get(z.department_id) : null
    return {
      id: z.id,
      titel: z.title,
      herkunft: [FORUM_CATEGORY_LABEL[z.category] ?? 'Beitrag', bereich].filter(Boolean).join(' · '),
      ziel: `/admin/lehrerzimmer/${q(z.id)}`,
    }
  })
  return gruppe('lehrerzimmer', nachRang(treffer, (x) => x.titel, ctx.woerter), r.count ?? 0)
}

// ── Checklisten (im Code) ───────────────────────────────────────────────────

export const sucheChecklisten: GruppenSuche = async (ctx) => {
  const treffer = CHECKLISTEN_LISTEN.filter((l) => passtAlle(l.titel, ctx.woerter)).map((l) => ({
    id: l.id,
    titel: l.titel,
    herkunft: `Für ${l.fuerWen.join(', ')}`,
    ziel: checklisteHref(l.id),
  }))
  return gruppe('checklisten', nachRang(treffer, (x) => x.titel, ctx.woerter), treffer.length)
}

// ── Schulrecht (Inhaltsverzeichnis im Code) ─────────────────────────────────

const HLL = 'HLL'

export const sucheSchulrecht: GruppenSuche = async (ctx) => {
  const normen = (verzeichnis as unknown as { normen: [string, string, string][] }).normen
  const treffer = normen
    .filter(([kuerzel, nr, titel]) => passtAlle(`${kuerzel} ${nr} ${titel}`, ctx.woerter))
    .map(([kuerzel, nr, titel]) => ({
      id: `${kuerzel} ${nr}`,
      // Leitlinien heißen nach ihrem Namen (nr), Gesetze nach Paragraph und Überschrift
      titel: kuerzel === HLL ? nr : titel ? `${nr} ${titel}` : nr,
      herkunft: kuerzel === HLL ? `Handlungsleitlinie${titel ? ` · ${titel}` : ''}` : kuerzel,
      ziel: `${SCHULRECHT_HREF}?kuerzel=${q(kuerzel)}&nr=${q(nr)}`,
    }))
  return gruppe('schulrecht', nachRang(treffer, (x) => x.titel, ctx.woerter), treffer.length)
}

// ── Nutzer ──────────────────────────────────────────────────────────────────

type NutzerZeile = { id: string; name: string | null; email: string | null; department_id: string | null; gesamt: number | string }

export const sucheNutzer: GruppenSuche = async (ctx) => {
  if (ctx.text.length < NUTZER_MIN_ZEICHEN) return gruppe('nutzer', [], 0)
  // Regeln der Nutzerliste (GET /api/admin/users): Lehrkräfte sehen nur Azubis mit Bereich im
  // gewählten Bereich (bzw. in allen), der Super-Admin alle Konten des Bereichs (bzw. alle).
  const r = await ctx.service().rpc('schnellsuche_nutzer', {
    p_woerter: ctx.woerter.map((w) => w.gefaltet),
    p_bereiche: ctx.bereiche,
    p_nur_azubis: !ctx.isSuperAdmin,
    p_limit: TREFFER_JE_GRUPPE,
  })
  pruefe(r, 'nutzer')
  const zeilen = (Array.isArray(r.data) ? r.data : []) as NutzerZeile[]
  const treffer = zeilen
    .map((z) => ({ ...z, anzeige: z.name || z.email }))
    // Weder Name noch E-Mail: kein Treffer
    .filter((z): z is typeof z & { anzeige: string } => !!z.anzeige)
    .map((z) => ({
      id: z.id,
      titel: z.anzeige,
      ...(ctx.bereiche ? {} : { herkunft: mitBereich(ctx, z.department_id, '') || undefined }),
      // Die Detailseite gibt es nur für den Super-Admin; sonst die Nutzerliste mit dem Namen im Suchfeld
      ...(ctx.isSuperAdmin ? { ziel: `/admin/users/${q(z.id)}` } : { ziel: '/admin/users', suche: z.anzeige }),
    }))
  return gruppe('nutzer', treffer, zeilen.length > 0 ? Number(zeilen[0].gesamt) || zeilen.length : 0)
}

export const GRUPPEN_SUCHE: Record<SuchGruppeId, GruppenSuche> = {
  faecher: sucheFaecher,
  fragen: sucheFragen,
  nachweise: sucheNachweise,
  pruefungen: suchePruefungen,
  materialien: sucheMaterialien,
  regal: sucheRegal,
  lehrerzimmer: sucheLehrerzimmer,
  checklisten: sucheChecklisten,
  schulrecht: sucheSchulrecht,
  nutzer: sucheNutzer,
}
