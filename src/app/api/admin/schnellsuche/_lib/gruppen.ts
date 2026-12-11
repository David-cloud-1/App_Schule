// PROJ-141: Ein Baustein je Inhaltsgruppe der Schnellsuche. Jeder liest mit der Anmeldung der
// Person (Zeilenschutz der Datenbank) und setzt dieselben Zusatzbedingungen wie die Listenseite
// der Gruppe: Papierkorb nie, Materialien nur eigene, Regal nur freigegebene, private
// Nachweis-Fragen nur für den Super-Admin, Nutzer wie in der Nutzerliste.
// Fehlermeldungen nennen den Suchtext nie.
import type { SupabaseClient } from '@supabase/supabase-js'
import { BEREICHS_GRUPPEN, OHNE_SUCHFELD, relevanteWoerter, type SuchGruppe, type SuchGruppeId, type SuchTreffer } from '@/lib/schnellsuche'
import {
  ausschnitt,
  codeForm,
  fundstelle,
  KANDIDATEN,
  kurz,
  nachRang,
  passtAlle,
  TREFFER_JE_GRUPPE,
  woerterFuerDatenbank,
  wortFilter,
  type SuchWort,
} from '@/lib/schnellsuche-server'
import { ABLAUF_TABELLE } from '@/lib/werkzeugkiste-server'
import { LISTEN_SPALTEN, zeileZuMaterial, type ListenZeile } from '@/lib/werkzeugkiste-materialien-server'
import { ablaufHref, findeWerkzeug, WERKZEUGKISTE_HREF } from '@/lib/werkzeugkiste'
import { FORUM_CATEGORY_LABEL, type ForumCategory } from '@/lib/forum'
import { leitlinieHref } from '@/lib/leitlinien/adressen'
import { leitlinienSuchEintraege } from '@/lib/leitlinien/server'
import { baueIndex, suche as sucheLeitlinien } from '@/lib/leitlinien/such-logik'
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

export { BEREICHS_GRUPPEN }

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

/**
 * Gruppen ohne eigenes Suchfeld auf ihrer Seite (Fächer, Übungsprüfungen, Checklisten) liefern
 * mehr Treffer mit: „Alle n anzeigen“ klappt sie in der Suche auf, statt eine Seite ohne Suchtext
 * zu öffnen. Die anderen liefern 4.
 */
function gruppe(id: SuchGruppeId, treffer: SuchTreffer[], gesamt: number): SuchGruppe {
  const max = OHNE_SUCHFELD.includes(id) ? KANDIDATEN : TREFFER_JE_GRUPPE
  return { id, treffer: treffer.slice(0, max), gesamt: Math.max(gesamt, treffer.length) }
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
  // Wörter in Fragetext oder Antworten findet die Datenbankfunktion fragen_suchen (Sichtbarkeit wie
  // die Zeilenregel); Bereich, Papierkorb und private Fragen filtern wir wie die Fragenliste.
  // Bereich und gelöschte Fächer prüft die Funktion selbst: PostgREST kann das Ergebnis einer
  // Funktion nicht nach eingebetteten Tabellen filtern. Filter- und Sortierspalten müssen im select stehen.
  let fragen = ctx.supabase
    .rpc('fragen_suchen_im_bereich', { p_woerter: woerterFuerDatenbank(ctx.woerter), p_bereiche: ctx.bereiche }, { count: 'exact' })
    .select(
      'id, question_text, is_active, is_private, created_at, topic_id, topics ( id, name, subject_id ), answer_options ( option_text ), question_subjects ( subjects ( id, code, name, department_id, deleted_at ) )',
    )
  // Private Nachweis-Fragen (PROJ-46) zeigt die Fragenverwaltung nur dem Super-Admin
  if (!ctx.isSuperAdmin) fragen = fragen.eq('is_private', false)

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
    // Steht das Wort weit hinten, zeigt der Titel die Stelle (sonst schneidet die Zeile sie ab)
    const titel = imText && fundstelle(z.question_text, ctx.woerter) > 40 ? ausschnitt(z.question_text, ctx.woerter, 90, 15) : kurz(z.question_text)
    return {
      id: z.id,
      titel,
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
  // Wer was sieht, entscheidet allein regal_liste; sie sucht Wort für Wort mit Umlaut-Angleichung
  const a = pruefe(
    await ctx.supabase.rpc('regal_liste', { p_suche: relevanteWoerter(ctx.text), p_fach: null, p_werkzeug: null, p_sort: 'neueste', p_limit: 100, p_offset: 0 }),
    'regal',
  )
  const nachId = new Map<string, RegalTreffer>()
  for (const z of (Array.isArray(a.data) ? a.data : []) as RegalTreffer[]) nachId.set(z.freigabe_id, z)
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

// ── Leitlinien (im Code, PROJ-152) ─────────────────────────────────────────

// Der Index entsteht einmal je Serverinstanz; dieselben Regeln wie die Suche auf der Seite „Leitlinien“
let leitlinienIndex: ReturnType<typeof baueIndex> | null = null

export const sucheLeitlinienGruppe: GruppenSuche = async (ctx) => {
  leitlinienIndex ??= baueIndex(leitlinienSuchEintraege())
  const treffer = sucheLeitlinien(leitlinienIndex, ctx.text).map((t) => ({
    id: t.eintrag.slug,
    titel: t.eintrag.titel,
    ...(t.ausschnitt ? { ausschnitt: t.ausschnitt } : {}),
    herkunft: t.eintrag.bereich,
    ziel: leitlinieHref(t.eintrag.slug),
  }))
  return gruppe('leitlinien', treffer, treffer.length)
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
  leitlinien: sucheLeitlinienGruppe,
  schulrecht: sucheSchulrecht,
  nutzer: sucheNutzer,
}
