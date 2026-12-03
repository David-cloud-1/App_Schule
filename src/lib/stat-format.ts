/**
 * Zahlen und Wörter für die Pillen oben auf „Heute“ (PROJ-147, B96).
 * Die Pillen müssen bei 360 px Breite samt Wort in eine Zeile passen.
 */

/** Bis 9.999 ausgeschrieben („1.234“), darüber kurz („25,8 Tsd.“). */
export function compactNumber(n: number): string {
  if (Math.abs(n) < 10_000) return n.toLocaleString('de-DE')
  if (Math.abs(n) < 1_000_000) {
    const k = Math.floor(n / 100) / 10
    return `${k.toLocaleString('de-DE', { maximumFractionDigits: k >= 100 ? 0 : 1 })} Tsd.`
  }
  const m = Math.floor(n / 100_000) / 10
  return `${m.toLocaleString('de-DE', { maximumFractionDigits: 1 })} Mio.`
}

/**
 * Kurzes Wort für die Währung des Bereichs: „Frachtmünzen“ → „Münzen“,
 * „Reisetaler“ → „Taler“. Unbekannte Namen bleiben, wie sie sind.
 */
export function currencyWord(currencyName: string | null | undefined): string {
  const name = (currencyName ?? '').trim()
  if (!name) return 'Münzen'
  if (/münzen$/i.test(name)) return 'Münzen'
  if (/taler$/i.test(name)) return 'Taler'
  return name
}
