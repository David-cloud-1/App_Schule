import { LeitlinienUebersicht } from '@/components/leitlinien/leitlinien-uebersicht'
import { leitlinienSuchEintraege } from '@/lib/leitlinien/server'

export const metadata = { title: 'Leitlinien' }

/** Die Texte kommen auf dem Server aus der Momentaufnahme; der Browser sucht darin beim Tippen (PROJ-151). */
export default function LeitlinienPage() {
  return <LeitlinienUebersicht eintraege={leitlinienSuchEintraege()} />
}
