import { DuellUebersicht } from '@/components/duell/duell-uebersicht'
import { getDuellViewer } from '@/lib/duell-viewer'

export default async function DuellPage() {
  const viewer = await getDuellViewer('/duell')
  return <DuellUebersicht darfHerausfordern={viewer.istAzubi} currencyName={viewer.currencyName} />
}
