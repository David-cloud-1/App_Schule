import { CHECKLISTEN_LISTEN } from '@/lib/checklisten/listen'
import { LEITLINIEN } from './inhalt'
import type { LeitlinieEintrag } from './typen'

export function findeLeitlinieNachSlug(slug: string): LeitlinieEintrag | null {
  return LEITLINIEN.find((l) => l.slug === slug) ?? null
}

/** Die Leitlinie, unter der eine Checkliste steht: die erste ihrer Quellen */
export function slugFuerCheckliste(checklisteId: string): string | null {
  const liste = CHECKLISTEN_LISTEN.find((l) => l.id === checklisteId)
  const kennung = liste?.quellen[0]?.leitlinie
  return LEITLINIEN.find((l) => l.kennung === kennung)?.slug ?? null
}

/** Kennungen der Checklisten, die unter einer Leitlinie stehen */
export function checklistenFuerSlug(slug: string): string[] {
  const l = findeLeitlinieNachSlug(slug)
  if (!l) return []
  return CHECKLISTEN_LISTEN.filter((c) => c.quellen[0]?.leitlinie === l.kennung).map((c) => c.id)
}
