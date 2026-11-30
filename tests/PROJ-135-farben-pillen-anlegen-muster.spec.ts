import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-135: Farben mit fester Bedeutung, weniger Pillen, Anlegen-Muster
// ============================================================
// Ohne Anmeldung prüfbar: Seitenschutz der neuen Seite „Fragen bearbeiten“.
// Farbregel, Kontraste und Verlassen-Schutz stehen in den Vitest-Tests:
// src/components/admin/auswahl-waechter.test.ts, auswahl-optik.test.tsx,
// src/lib/workspace-theme.test.ts, src/hooks/use-leave-guard.test.tsx,
// src/app/admin/leistungsnachweise/[id]/fragen/page.test.tsx
// ============================================================

const ID = '00000000-0000-4000-8000-000000000000'

test('Seite „Fragen bearbeiten“ leitet ohne Anmeldung zum Login', async ({ page }) => {
  await page.goto(`/admin/leistungsnachweise/${ID}/fragen`)
  await expect(page).toHaveURL(/\/login/)
})

test('Fragen eines Entwurfs ohne Anmeldung ändern ergibt 401', async ({ request }) => {
  const res = await request.patch(`/api/admin/assessments/${ID}`, { data: { questionIds: [] } })
  expect(res.status()).toBe(401)
})
