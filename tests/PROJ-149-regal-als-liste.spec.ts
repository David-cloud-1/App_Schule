import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-149: Regal des Kollegiums als Liste – leichter finden
// ============================================================
// Ohne Anmeldung prüfbar: Seitenschutz und die Absicherung der
// Regal-Schnittstelle (auch mit den neuen Angaben „von“ und „sortierung“).
// Die Oberflächen-Regeln stehen in den Vitest-Tests:
//   regal-reiter.test.tsx (Tabelle/Karten, Filter „Von“, Sortier-Köpfe,
//   ⋯-Menü, H5P, nur Texte), werkzeugkiste-regal-liste.test.ts (Regeln),
//   regal.test.ts (Schnittstelle: Durchreichen und 400 bei Unsinn).
// Die Sichtprüfung bei 375/768/1440 px, hell und dunkel, lief in der QA
// über eine vorübergehende Prüfseite (siehe QA-Abschnitt der Spec).
// ============================================================

test('Werkzeugkiste mit Regal leitet ohne Anmeldung zum Login', async ({ page }) => {
  await page.goto('/admin/werkzeugkiste?tab=regal&regal-von=kollegium&regal-sort=titel')
  await expect(page).toHaveURL(/\/login/)
})

for (const query of ['', '?von=mir', '?von=kollegium&sortierung=titel', '?sortierung=fach', '?von=quatsch']) {
  test(`Regal-Schnittstelle ${query || '(ohne Angaben)'} ohne Anmeldung ergibt 401`, async ({ request }) => {
    const res = await request.get(`/api/admin/werkzeugkiste/regal${query}`)
    expect([401, 403]).toContain(res.status())
    const text = await res.text()
    expect(text).not.toMatch(/freigabe_id|besitzer_name|titel/)
  })
}
