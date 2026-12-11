import { redirect } from 'next/navigation'
import { LEITLINIEN_HREF } from '@/lib/leitlinien/adressen'

/** Seit PROJ-151 heißt die Seite „Leitlinien“; alte Lesezeichen führen dorthin. */
export default function ChecklistenPage() {
  redirect(LEITLINIEN_HREF)
}
