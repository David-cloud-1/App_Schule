import type { SupabaseClient } from '@supabase/supabase-js'
import { SCHRITT_IDS, type ErsteSchritteStand, type SchrittId } from '@/lib/erste-schritte'

type TestlaufZiel = Pick<ErsteSchritteStand, 'testlaufNachweisId' | 'testlaufHindernis'>
const KEIN_ZIEL: TestlaufZiel = { testlaufNachweisId: null, testlaufHindernis: null }

/**
 * PROJ-140: Server-Seite von „Erste Schritte“. Erkennt offene Schritte an den
 * echten Daten und hält Erreichtes dauerhaft fest (T1). Alles läuft mit der
 * Sitzung der Person; ein Datenbank-Trigger sorgt dafür, dass ein erreichter
 * Schritt nie wieder leer wird (A3). Nur in API-Routen verwenden.
 */
export const ERSTE_SCHRITTE_TABELLE = 'erste_schritte'

const SPALTE: Record<SchrittId, string> = {
  faecher: 'faecher_am',
  fragen: 'fragen_am',
  nachweis: 'nachweis_am',
  ausprobieren: 'ausprobieren_am',
  material: 'material_am',
}

type Zeile = Record<string, string | null>

export interface SchritteKonto {
  supabase: SupabaseClient
  user: { id: string }
  role: string
  isSuperAdmin: boolean
}

/** „Fächer“ gibt es nur für die Rolle Lehrkraft */
export function schritteFuerRolle(role: string): SchrittId[] {
  return SCHRITT_IDS.filter((id) => id !== 'faecher' || role === 'teacher')
}

async function ladeZeile({ supabase, user }: SchritteKonto): Promise<Zeile | null> {
  const { data, error } = await supabase
    .from(ERSTE_SCHRITTE_TABELLE)
    .select('faecher_am, fragen_am, nachweis_am, ausprobieren_am, material_am, ausgeblendet_am')
    .eq('owner_id', user.id)
    .maybeSingle()
  if (error) throw error
  return (data as Zeile | null) ?? null
}

async function schreibe({ supabase, user }: SchritteKonto, werte: Zeile) {
  const { error } = await supabase
    .from(ERSTE_SCHRITTE_TABELLE)
    .upsert({ owner_id: user.id, ...werte }, { onConflict: 'owner_id' })
  if (error) throw error
}

/** Ist der Schritt an den echten Daten schon erreicht? Immer nur Eigenes. */
async function erkenne({ supabase, user }: SchritteKonto, id: SchrittId): Promise<boolean> {
  const abfragen = {
    faecher: () => supabase.from('teacher_subject_assignments').select('id').eq('teacher_id', user.id).limit(1),
    fragen: () =>
      supabase.from('content_versions').select('id').eq('changed_by', user.id).eq('content_type', 'question').limit(1),
    nachweis: () => supabase.from('graded_assessments').select('id').eq('created_by', user.id).limit(1),
    ausprobieren: () =>
      supabase.from('exam_sessions').select('id').eq('user_id', user.id).not('trial_assessment_id', 'is', null).limit(1),
    // T4: jedes fertige Material zählt, auch eine Kopie oder eine selbst gebaute Seite
    material: () => supabase.from('werkzeug_ablaeufe').select('id').eq('owner_id', user.id).eq('status', 'fertig').limit(1),
  }
  const { data, error } = await abfragen[id]()
  if (error) throw error
  return (data ?? []).length > 0
}

async function gleicheAb(konto: SchritteKonto, gemeldet: SchrittId | null) {
  const zeile = await ladeZeile(konto)
  const ids = schritteFuerRolle(konto.role)
  const offen = ids.filter((id) => !zeile?.[SPALTE[id]])
  const erkannt = await Promise.all(offen.map((id) => id === gemeldet || erkenne(konto, id)))
  const neu = offen.filter((_, i) => erkannt[i])
  const erledigt = (id: SchrittId) => !offen.includes(id) || neu.includes(id)
  // Bestand: Wer beim ersten Abgleich schon alles hat, sieht die Karte nie
  const nieZeigen = !zeile && ids.every(erledigt)

  if (!zeile || neu.length > 0) {
    const jetzt = new Date().toISOString()
    const werte: Zeile = Object.fromEntries(neu.map((id) => [SPALTE[id], jetzt]))
    if (nieZeigen) werte.ausgeblendet_am = jetzt
    await schreibe(konto, werte)
  }
  return {
    ausgeblendet: nieZeigen || !!zeile?.ausgeblendet_am,
    schritte: ids.map((id) => ({ id, erledigt: erledigt(id) })),
  }
}

/**
 * Neuester eigener Nachweis, bei dem ein Testlauf geht: nicht geschlossen,
 * mindestens eine Frage. Gibt es keinen, sagt `testlaufHindernis` warum.
 */
async function testlaufZiel(konto: SchritteKonto): Promise<TestlaufZiel> {
  const { supabase, user } = konto
  const { data, error } = await supabase
    .from('graded_assessments')
    .select('id, status, question_ids_snapshot, draft_question_ids, exam_question_sets(question_ids)')
    .eq('created_by', user.id)
    .neq('status', 'closed')
    .order('created_at', { ascending: false })
    .limit(20)
  if (error) throw error
  type Nachweis = {
    id: string
    status: string
    question_ids_snapshot: string[] | null
    draft_question_ids: string[] | null
    exam_question_sets: { question_ids: string[] | null } | null
  }
  const treffer = ((data ?? []) as unknown as Nachweis[]).find((a) => {
    const fragen = a.status === 'open' ? a.question_ids_snapshot : (a.draft_question_ids ?? a.exam_question_sets?.question_ids)
    return (fragen ?? []).length > 0
  })
  if (treffer) return { testlaufNachweisId: treffer.id, testlaufHindernis: null }
  const ohneFragen = data?.[0] as { id: string } | undefined
  if (ohneFragen) return { testlaufNachweisId: ohneFragen.id, testlaufHindernis: 'ohne-fragen' }
  // Nichts Ungeschlossenes: Gibt es überhaupt einen eigenen Nachweis?
  return (await erkenne(konto, 'nachweis')) ? { testlaufNachweisId: null, testlaufHindernis: 'geschlossen' } : KEIN_ZIEL
}

/** Voller Stand. Wirft, wenn sich etwas nicht lesen oder merken lässt: nie ein falscher Stand. */
export async function ladeErsteSchritte(konto: SchritteKonto): Promise<ErsteSchritteStand> {
  const stand = await gleicheAb(konto, null)
  // Ausgeblendet fragt niemand nach dem Ziel; nach dem Einblenden liest die Oberfläche neu
  return { ...stand, ...(stand.ausgeblendet ? KEIN_ZIEL : await testlaufZiel(konto)) }
}

export async function setzeAusgeblendet(konto: SchritteKonto, ausgeblendet: boolean): Promise<void> {
  await schreibe(konto, { ausgeblendet_am: ausgeblendet ? new Date().toISOString() : null })
}

/**
 * Einen Schritt am Ort des Geschehens merken (T2). Wirft nie, damit die
 * eigentliche Aktion weiterläuft. Ohne Zeile läuft der volle Abgleich: So bleibt
 * die Karte auch dann weg, wenn dieser Schritt einer Bestandslehrkraft als
 * letzter gefehlt hat und sie den Start noch nie geöffnet hat.
 */
export async function merkeSchritt(konto: SchritteKonto, id: 'fragen' | 'ausprobieren'): Promise<boolean> {
  if (konto.isSuperAdmin) return true
  try {
    const zeile = await ladeZeile(konto)
    if (!zeile) await gleicheAb(konto, id)
    else if (!zeile[SPALTE[id]]) await schreibe(konto, { [SPALTE[id]]: new Date().toISOString() })
    return true
  } catch (err) {
    console.error('[erste-schritte] merken', id, err)
    return false
  }
}
