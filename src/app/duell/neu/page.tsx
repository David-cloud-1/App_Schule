import { redirect } from 'next/navigation'
import { DuellNeu } from '@/components/duell/duell-neu'
import { DuelIdSchema } from '@/lib/duell'
import { getDuellViewer } from '@/lib/duell-viewer'

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default async function DuellNeuPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const viewer = await getDuellViewer('/duell/neu')
  // Lehrkräfte in der Schüleransicht können nicht herausfordern
  if (!viewer.istAzubi) redirect('/duell')

  const params = await searchParams
  const gegner = DuelIdSchema.safeParse(first(params.gegner))
  const revanche = DuelIdSchema.safeParse(first(params.revanche))
  return <DuellNeu gegnerId={gegner.success ? gegner.data : undefined} revancheId={revanche.success ? revanche.data : undefined} currencyName={viewer.currencyName} />
}
