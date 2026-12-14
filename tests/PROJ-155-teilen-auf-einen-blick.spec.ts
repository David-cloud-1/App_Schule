import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-155: Teilen auf einen Blick
// ============================================================
// Ohne Anmeldung prüfbar: „Link wieder an“ (PATCH, für „Rückgängig“) gibt
// nichts preis. Das Teilen-Fenster, die Liste und der Baukasten prüfen die
// Vitest-Tests (teilen-dialog.test.tsx, meine-materialien.test.tsx,
// baukasten-editor.test.tsx, link-wieder-an.test.ts) und die Datenbank-Probe
// supabase/tests/proj155_link_wieder_an_probe.sql.
// ============================================================

const MATERIAL = '00000000-0000-4000-8000-000000000155'
const CODE = 'ab12'.repeat(12)

for (const art of ['azubis', 'loesungen']) {
  test(`Link wieder an (${art}) ohne Anmeldung ergibt 401 und verrät nichts`, async ({ request }) => {
    const res = await request.patch(`/api/admin/werkzeugkiste/ablaeufe/${MATERIAL}/link?art=${art}`, { data: { code: CODE } })
    expect([401, 403]).toContain(res.status())
    expect(await res.text()).not.toMatch(/code|owner_id|\/s\/|\/l\//)
  })
}
