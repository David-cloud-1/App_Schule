/** Adressen der Leitlinien (PROJ-152). Ohne Abhängigkeiten, damit jeder sie laden darf. */
export const LEITLINIEN_HREF = '/admin/leitlinien'

export function leitlinieHref(slug: string): string {
  return `${LEITLINIEN_HREF}/${encodeURIComponent(slug)}`
}

/** Eine Checkliste steht unter ihrer Leitlinie */
export function leitlinieCheckHref(slug: string, checkliste: string): string {
  return `${leitlinieHref(slug)}/checkliste/${encodeURIComponent(checkliste)}`
}

/** PROJ-124: Die Notfall-Ansicht ist die Seite der Leitlinie „Erste Hilfe im Unterricht“ (Symbol in der Kopfzeile) */
export const NOTFALL_HREF = `${LEITLINIEN_HREF}/erste-hilfe-im-unterricht`
