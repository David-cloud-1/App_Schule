import { redirect } from 'next/navigation'
import { checklisteHref } from '@/lib/checklisten/liste'
import { findeCheckliste } from '@/lib/checklisten/listen'
import { LEITLINIEN_HREF } from '@/lib/leitlinien/adressen'

/** Alte Adresse: führt zur Checkliste unter ihrer Leitlinie (PROJ-151). Unbekanntes führt zur Übersicht. */
export default async function ChecklisteAlteAdresse({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const liste = findeCheckliste(id)
  redirect(liste ? checklisteHref(liste.id) : LEITLINIEN_HREF)
}
