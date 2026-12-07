import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-150: Für Azubis (Link) auch für Materialien aus dem Regal
// ============================================================
// Ohne Anmeldung prüfbar: die neue Regal-Link-Schnittstelle und der
// Filter „Nur mit meinem Link“ geben nichts preis. Die Regeln (wer darf,
// wann geht der Link aus) stehen in den Vitest-Tests regal-link.test.ts,
// links.test.ts, link-fuer-alle.test.tsx und regal-reiter.test.tsx sowie
// in den Live-Prüfungen der Datenbank (siehe QA-Abschnitt der Spec).
// ============================================================

const FREIGABE = '00000000-0000-4000-8000-000000000150'

for (const methode of ['get', 'post', 'delete'] as const) {
  test(`Regal-Link ${methode.toUpperCase()} ohne Anmeldung ergibt 401`, async ({ request }) => {
    const res = await request[methode](`/api/admin/werkzeugkiste/regal/${FREIGABE}/link`)
    expect([401, 403]).toContain(res.status())
    const text = await res.text()
    expect(text).not.toMatch(/token|freigabe_id|owner_id|\/s\//)
  })
}

test('Regal-Liste mit Filter „mein Link“ ohne Anmeldung ergibt 401', async ({ request }) => {
  const res = await request.get('/api/admin/werkzeugkiste/regal?link=mein')
  expect([401, 403]).toContain(res.status())
  expect(await res.text()).not.toMatch(/mein_link|link_moeglich|titel/)
})

test('Werkzeugkiste mit Link-Filter leitet ohne Anmeldung zum Login', async ({ page }) => {
  await page.goto('/admin/werkzeugkiste?tab=regal&regal-link=mein')
  await expect(page).toHaveURL(/\/login/)
})

test('Ungültiger Azubi-Link zeigt keine Inhalte', async ({ request }) => {
  const res = await request.get('/s/gibt-es-nicht-150')
  expect([404, 410]).toContain(res.status())
})
