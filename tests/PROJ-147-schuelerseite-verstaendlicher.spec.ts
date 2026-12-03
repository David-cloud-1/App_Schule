import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-147: Schülerseite verständlicher (B93–B101)
// ============================================================
// Ohne Anmeldung prüfbar: Seitenschutz der geänderten Seiten und die
// Absicherung der Schnittstellen. Die Oberflächen-Regeln stehen in den
// Vitest-Tests neben den Bausteinen:
//   blitz-round-client.test.tsx (keine Uhr, kein Versuch vor „Los geht’s“),
//   answer-feedback-bar.test.tsx, stat-pill.test.tsx, gaps-intro.test.tsx,
//   streak-text.test.ts, schuelerseite-texte.test.ts, pseudonym-grammar.test.ts.
// Die Sichtprüfung bei 360/390/768 px lief in der QA über eine
// vorübergehende Prüfseite (siehe QA-Abschnitt der Spec).
// ============================================================

test.describe('PROJ-147: geänderte Seiten nur mit Anmeldung', () => {
  for (const path of ['/blitzrunde', '/quiz?mode=weak', '/subjects', '/', '/profile']) {
    test(`${path} leitet ohne Anmeldung zum Login`, async ({ page }) => {
      await page.goto(path)
      await expect(page).toHaveURL(/\/login/)
    })
  }
})

test('B93: Blitzrunde lässt sich ohne Anmeldung nicht starten', async ({ request }) => {
  const res = await request.post('/api/quiz/rounds', { data: { kind: 'blitz' } })
  expect(res.status()).toBe(401)
})

test('B100: „Neuen Namen würfeln“ ohne Anmeldung ergibt 401', async ({ request }) => {
  const res = await request.post('/api/profile/pseudonym')
  expect(res.status()).toBe(401)
})

test('B100: Geschlechter der Fantasienamen ändern ohne Anmeldung ergibt 401', async ({ request }) => {
  const res = await request.patch('/api/admin/departments/00000000-0000-4000-8000-000000000000', {
    data: { pseudonym_noun_genders: { Lieferung: 'f' } },
  })
  expect([401, 403]).toContain(res.status())
})
