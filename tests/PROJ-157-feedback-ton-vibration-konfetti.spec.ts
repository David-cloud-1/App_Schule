import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-157: Spürbares Feedback – Ton, Vibration und Konfetti
// ============================================================
// Reine Oberflächen-Änderung ohne neuen Server-Weg. Ohne Anmeldung prüfbar:
// die Spieloberflächen bleiben geschützt, und die ruhigen Bereiche
// (Anmeldung, Übungsprüfung) zeigen keinen Ton-Knopf.
//
// Die Regeln selbst stehen in den Vitest-Tests neben den Bausteinen:
//   src/lib/feier.test.ts (Feier-Regel), src/lib/feedback.test.ts (Ton,
//   Vibration, Konfetti, Freigabe bei Berührung), ton-knopf.test.tsx,
//   quiz-round-client.test.tsx, blitz-round-client.test.tsx.
// Der Durchlauf in echtem Chromium (Klänge im AudioContext, Vibrationsmuster,
// Konfetti, „Bewegung reduzieren“, 375/768/1440 px) lief in der QA über eine
// vorübergehende Prüfseite (siehe QA-Abschnitt der Spec).
// ============================================================

test.describe('PROJ-157: Spieloberflächen mit Feedback nur mit Anmeldung', () => {
  for (const path of ['/quiz', '/quiz?mode=weak', '/blitzrunde']) {
    test(`${path} leitet ohne Anmeldung zum Login`, async ({ page }) => {
      await page.goto(path)
      await expect(page).toHaveURL(/\/login/)
    })
  }
})

test('PROJ-157: Die Anmeldeseite hat keinen Ton-Knopf', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByTestId('ton-knopf')).toHaveCount(0)
})

test('PROJ-157: Die Übungsprüfung bleibt ruhig (geschützt, ohne Ton-Knopf)', async ({ page }) => {
  await page.goto('/exam')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByTestId('ton-knopf')).toHaveCount(0)
})
