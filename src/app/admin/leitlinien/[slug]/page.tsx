import { redirect } from 'next/navigation'
import { LeitlinieSeite } from '@/components/leitlinien/leitlinie-seite'
import { LEITLINIEN_HREF } from '@/lib/leitlinien/adressen'
import { leitlinieDetail } from '@/lib/leitlinien/server'

export const metadata = { title: 'Leitlinie' }

export default async function LeitlinieSeitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const detail = leitlinieDetail(slug)
  // Unbekannte Kennung: zurück zur Übersicht, nie eine Fehlerseite
  if (!detail) redirect(LEITLINIEN_HREF)
  return <LeitlinieSeite detail={detail} />
}
