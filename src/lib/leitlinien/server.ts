import { findeLeitlinie } from '@/lib/checklisten/leitlinien'
import { CHECKLISTEN_LISTEN } from '@/lib/checklisten/listen'
import { setzeLeitlinie } from '@/lib/checklisten/setzer'
import type { OriginalAnsicht } from '@/lib/checklisten/leitlinien-typen'
import { bereichName } from './bereich'
import { leseNotfall, type NotfallInhalt } from './notfall'
import { nummerierte, veredle } from './veredeln'
import { LEITLINIEN } from './inhalt'
import { checklistenFuerSlug, findeLeitlinieNachSlug } from './katalog'
import type { LeitlinieSuchEintrag, LeitlinienArt } from './typen'

/** Nur auf dem Server: setzt feste Angaben und Text der Momentaufnahme zusammen (PROJ-152) */
export function leitlinienSuchEintraege(): LeitlinieSuchEintrag[] {
  const liste: LeitlinieSuchEintrag[] = []
  for (const l of LEITLINIEN) {
    const roh = findeLeitlinie(l.kennung)
    if (!roh) continue
    liste.push({
      slug: l.slug,
      titel: l.titel,
      bereich: bereichName(roh.bereich),
      stand: roh.stand,
      woerter: l.woerter,
      text: roh.text,
      checkliste: checklistenFuerSlug(l.slug)[0] ?? null,
    })
  }
  return liste.sort((a, b) => a.titel.localeCompare(b.titel, 'de'))
}

export interface LeitlinieDetail {
  slug: string
  titel: string
  bereich: string
  stand: string | null
  original: OriginalAnsicht
  checklisten: { id: string; titel: string }[]
  pdf: boolean
  formulare: string[]
  art: LeitlinienArt | null
  /** Nur bei Art „notfall“: die Abschnitte der Leitlinie im Wortlaut */
  notfall: NotfallInhalt | null
}

export function leitlinieDetail(slug: string): LeitlinieDetail | null {
  const l = findeLeitlinieNachSlug(slug)
  const roh = l ? findeLeitlinie(l.kennung) : null
  if (!l || !roh) return null
  // Überschriften kennt der Setzer aus den geprüften Checklisten (sonst bleibt es bei Absätzen und Listen)
  const ueberschriften = CHECKLISTEN_LISTEN.flatMap((c) => c.quellen)
    .filter((q) => q.leitlinie === l.kennung)
    .flatMap((q) => q.ueberschriften ?? [])
  const bereich = bereichName(roh.bereich)
  return {
    slug: l.slug,
    titel: l.titel,
    bereich,
    stand: roh.stand,
    original: {
      schluessel: l.slug,
      titel: l.titel,
      bereich,
      stand: roh.stand,
      geaendert: roh.pruefsumme !== l.pruefsumme,
      // Info-Seiten werden voll veredelt; sonst werden nur Reihenfolgen („1. … 8. …“) als nummerierte Liste gesetzt
      bloecke: l.art ? veredle(setzeLeitlinie(roh.text, ueberschriften)) : nummerierte(setzeLeitlinie(roh.text, ueberschriften)),
    },
    checklisten: checklistenFuerSlug(l.slug).flatMap((id) => {
      const c = CHECKLISTEN_LISTEN.find((x) => x.id === id)
      return c ? [{ id: c.id, titel: c.titel }] : []
    }),
    pdf: l.pdf,
    formulare: [...l.formulare],
    art: l.art ?? null,
    notfall: l.art === 'notfall' ? leseNotfall(roh.text) : null,
  }
}
