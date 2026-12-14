import { notFound } from 'next/navigation'
import { DuelSeite } from '@/components/duell/duell-seite'
import { DuelIdSchema } from '@/lib/duell'
import { getDuellViewer } from '@/lib/duell-viewer'

export default async function DuellDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!DuelIdSchema.safeParse(id).success) notFound()
  const viewer = await getDuellViewer(`/duell/${id}`)
  return <DuelSeite id={id} istAzubi={viewer.istAzubi} currencyName={viewer.currencyName} />
}
