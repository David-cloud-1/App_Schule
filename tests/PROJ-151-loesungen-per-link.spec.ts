import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-151: Werkzeugkiste – Lösungen per Link teilen
// ============================================================
// Ohne Anmeldung prüfbar: Die Link-Schnittstellen mit `?art=loesungen`
// geben nichts preis, und die öffentliche Seite `/l/<code>` zeigt bei
// ungültigen Codes nur „nicht mehr aktiv“, ohne Index und ohne Speicherung.
// Erzeugen, Abschalten und die Oberfläche prüfen die Vitest-Tests
// (loesungslink.test.ts, l/[code]/route.test.ts, link-fuer-alle.test.tsx,
// regal-reiter.test.tsx) sowie die Live-Prüfungen der Datenbank (QA-Abschnitt der Spec).
// ============================================================

const MATERIAL = '00000000-0000-4000-8000-000000000151'
const FREIGABE = '00000000-0000-4000-8000-000000000152'

for (const pfad of [`/api/admin/werkzeugkiste/ablaeufe/${MATERIAL}/link`, `/api/admin/werkzeugkiste/regal/${FREIGABE}/link`]) {
  for (const methode of ['get', 'post', 'delete'] as const) {
    test(`Lösungslink ${methode.toUpperCase()} ${pfad.includes('regal') ? 'aus dem Regal' : 'eigenes Material'} ohne Anmeldung ergibt 401`, async ({ request }) => {
      const res = await request[methode](`${pfad}?art=loesungen`)
      expect([401, 403]).toContain(res.status())
      expect(await res.text()).not.toMatch(/code|owner_id|\/l\//)
    })
  }
}

test('Unbekannte Art ohne Anmeldung verrät nichts über die Prüfung (erst die Anmeldung)', async ({ request }) => {
  const res = await request.get(`/api/admin/werkzeugkiste/ablaeufe/${MATERIAL}/link?art=alles`)
  expect([401, 403]).toContain(res.status())
})

test('Ungültiger Lösungslink zeigt „nicht mehr aktiv“, ohne Index und ohne Zwischenspeicher', async ({ request }) => {
  const res = await request.get('/l/gibt-es-nicht-151')
  expect(res.status()).toBe(404)
  expect(res.headers()['x-robots-tag']).toMatch(/noindex/)
  expect(res.headers()['cache-control']).toMatch(/no-store/)
  expect(await res.text()).toContain('Dieser Link ist nicht mehr aktiv.')
})

test('Lösungslink führt ohne Anmeldung nicht zum Login', async ({ page }) => {
  const res = await page.goto('/l/gibt-es-nicht-151')
  expect(res?.status()).toBe(404)
  await expect(page).not.toHaveURL(/\/login/)
})

test('Link-Übersicht ohne Anmeldung ergibt 401', async ({ request }) => {
  const res = await request.get('/api/admin/werkzeugkiste/links?seite=1')
  expect([401, 403]).toContain(res.status())
  expect(await res.text()).not.toMatch(/loesungen|titel/)
})
