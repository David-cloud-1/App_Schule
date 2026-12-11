import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextRequest, NextResponse } from 'next/server'
import { requireTeacherOrAdmin } from '../../../_lib/auth'
import { NOT_FOUND, leitlinieAusAdresse } from '../../_lib/leitlinien-api'

type Ctx = { params: Promise<{ slug: string }> }

/** Lesbarer Dateiname: Sonderzeichen für Dateisysteme raus, Umlaute bleiben */
function dateiname(titel: string): string {
  return `${titel.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()}.pdf`
}

/**
 * GET /api/admin/leitlinien/[slug]/pdf?datei=original|formular-N (PROJ-152): das Original-PDF
 * oder ein Formular. Die Dateien liegen außerhalb des öffentlichen Ordners (`private/leitlinien`)
 * und sind nur mit Anmeldung als Lehrer-Rolle abrufbar. Der Dateiname kommt nie aus der Eingabe,
 * sondern aus der festen Zuordnung in der Inhaltsdatei.
 */
export async function GET(request: NextRequest, ctx: Ctx) {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error
  const { slug } = await ctx.params
  const leitlinie = leitlinieAusAdresse(slug)
  if (!leitlinie) return NOT_FOUND()

  const wahl = request.nextUrl.searchParams.get('datei') ?? 'original'
  let datei: string
  let name: string
  if (wahl === 'original') {
    if (!leitlinie.pdf) return NOT_FOUND()
    datei = `${leitlinie.slug}.pdf`
    name = dateiname(`Leitlinie ${leitlinie.titel}`)
  } else {
    const m = /^formular-(\d{1,2})$/.exec(wahl)
    const titel = m ? leitlinie.formulare[Number(m[1])] : undefined
    if (!m || !titel) return NOT_FOUND()
    datei = `${leitlinie.slug}--formular-${m[1]}.pdf`
    name = dateiname(titel)
  }

  let inhalt: Buffer
  try {
    inhalt = await readFile(path.join(process.cwd(), 'private', 'leitlinien', datei))
  } catch {
    console.error('[api/admin/leitlinien/pdf] Datei fehlt:', datei)
    return NextResponse.json({ error: 'Diese Datei ist gerade nicht verfügbar.' }, { status: 404 })
  }
  return new NextResponse(new Uint8Array(inhalt), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="leitlinie.pdf"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
