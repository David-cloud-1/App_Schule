import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { getDepartmentForUser } from '@/lib/departments'

/**
 * „Neuen Namen würfeln“ im Profil. Seit PROJ-147 (B100) baut den Namen allein
 * die Datenbankfunktion generate_unique_pseudonym(): Nomen des eigenen
 * Bereichs, Adjektiv passend zum Geschlecht gebeugt, eindeutig.
 */
export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const service = createServiceClient()
  const department = await getDepartmentForUser(supabase, user.id)

  // Selten kann ein Name zwischen Erzeugen und Speichern vergeben werden
  // (eindeutiger Index) – dann einmal neu würfeln.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: pseudonym, error: rpcError } = await service.rpc('generate_unique_pseudonym', {
      p_department_id: department?.id ?? null,
    })
    if (rpcError || typeof pseudonym !== 'string') {
      console.error('[POST /api/profile/pseudonym] generate', rpcError?.message)
      return NextResponse.json({ error: 'Kein eindeutiger Name gefunden' }, { status: 500 })
    }

    const { error } = await service.from('profiles').update({ pseudonym }).eq('id', user.id)
    if (!error) return NextResponse.json({ pseudonym })
    if (error.code !== '23505') {
      console.error('[POST /api/profile/pseudonym] update', error.message)
      return NextResponse.json({ error: 'Name konnte nicht gespeichert werden' }, { status: 500 })
    }
  }

  return NextResponse.json({ error: 'Kein eindeutiger Name gefunden' }, { status: 500 })
}
