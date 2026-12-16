import type { TeilAuswahl } from '@/lib/werkzeugkiste'

/**
 * Absicherung gegen zu kleine Teile (PROJ-69).
 *
 * Stehen vor einem großen Abschnitt nur Überschriften ohne eigenen Text, machte der Kern
 * daraus einen eigenen Teil. Für so einen Teil baut der Kern keinen Auftrag („Zu wenig Text
 * in der gewählten Auswahl.“, Grenze 200 Zeichen). Der Kern hängt solche Teile inzwischen
 * selbst an; die App tut es hier noch einmal, damit auch ein älterer Kern keinen leeren Teil
 * liefert.
 *
 * Regeln wie im Kern: Ein zu kleiner Teil kommt an den nächsten Teil, sonst an den vorigen.
 * Nur Teile derselben Art (Abschnitte oder Seiten) werden verbunden, nie mit einem Ausschnitt
 * eines zerlegten Abschnitts: Dessen Positionen beziehen sich auf genau seine Auswahl.
 */

/** Unter so vielen Zeichen Skripttext gilt ein Teil als zu klein (wie TEIL_ZEICHEN_KLEIN im Kern) */
export const TEIL_ZEICHEN_KLEIN = 400

interface Teil {
  auswahl: TeilAuswahl
  zeichen: number
}

function art(a: TeilAuswahl): 'abschnitte' | 'seiten' | null {
  if (a.ausschnitt) return null
  if (a.abschnitte.length > 0 || a.vorspann) return a.seiten ? null : 'abschnitte'
  return a.seiten ? 'seiten' : null
}

function passen(a: TeilAuswahl, b: TeilAuswahl): boolean {
  const x = art(a)
  return x !== null && x === art(b)
}

/** Verbindet zwei benachbarte Teile; `vorne` steht im Skript vor `hinten` */
function verbinde<T extends Teil>(vorne: T, hinten: T): T {
  const a = vorne.auswahl
  const b = hinten.auswahl
  const seiten = [a.seiten, b.seiten].filter(Boolean).join(',')
  const zuGross = (vorne as { zuGross?: boolean }).zuGross || (hinten as { zuGross?: boolean }).zuGross
  return {
    ...(vorne.zeichen >= hinten.zeichen ? vorne : hinten),
    auswahl: {
      seiten,
      abschnitte: [...a.abschnitte, ...b.abschnitte],
      ...(a.vorspann || b.vorspann ? { vorspann: true } : {}),
    },
    zeichen: vorne.zeichen + hinten.zeichen,
    ...(zuGross ? { zuGross: true } : {}),
  }
}

export function kleineTeileAnhaengen<T extends Teil>(teile: T[]): T[] {
  const liste = [...teile]
  let i = 0
  while (liste.length > 1 && i < liste.length) {
    const teil = liste[i]
    if (teil.zeichen >= TEIL_ZEICHEN_KLEIN) {
      i++
    } else if (i + 1 < liste.length && passen(teil.auswahl, liste[i + 1].auswahl)) {
      liste.splice(i, 2, verbinde(teil, liste[i + 1]))
    } else if (i > 0 && passen(liste[i - 1].auswahl, teil.auswahl)) {
      liste.splice(i - 1, 2, verbinde(liste[i - 1], teil))
    } else {
      i++
    }
  }
  return liste
}
