import { notFound } from 'next/navigation'
import { DuellEinladung } from '@/components/duell/duell-einladung'
import { DuelInviteCodeSchema } from '@/lib/duell'
import { getDuellViewer } from '@/lib/duell-viewer'

export default async function DuellEinladungPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  if (!DuelInviteCodeSchema.safeParse(code).success) notFound()
  // Ohne Konto geht es zur Anmeldung und danach genau hierher zurück
  const viewer = await getDuellViewer(`/duell/einladung/${code}`)
  return <DuellEinladung code={code} istAzubi={viewer.istAzubi} currencyName={viewer.currencyName} />
}
