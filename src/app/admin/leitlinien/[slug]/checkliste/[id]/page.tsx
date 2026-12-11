import { redirect } from 'next/navigation'
import { CheckListeSeite } from '@/components/checklisten/checkliste-seite'
import { findeCheckliste } from '@/lib/checklisten/listen'
import { originalFuerListe } from '@/lib/checklisten/leitlinien'
import { LEITLINIEN_HREF, leitlinieCheckHref } from '@/lib/leitlinien/adressen'
import { slugFuerCheckliste } from '@/lib/leitlinien/katalog'

export const metadata = { title: 'Checkliste' }

/** Die Checkliste steht unter ihrer Leitlinie (PROJ-151); das Original wird auf dem Server gesetzt (PROJ-122). */
export default async function ChecklisteUnterLeitlinie({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params
  const liste = findeCheckliste(id)
  if (!liste) redirect(LEITLINIEN_HREF)
  const richtig = slugFuerCheckliste(liste.id)
  if (richtig && richtig !== slug) redirect(leitlinieCheckHref(richtig, liste.id))
  const { originale, anker } = originalFuerListe(liste)
  return <CheckListeSeite listeId={liste.id} originale={originale} anker={anker} />
}
