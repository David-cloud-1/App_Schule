import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-159: Duell – Grundablauf
// ============================================================
// Ohne Anmeldung prüfbar: alle Duell-Seiten und -Schnittstellen sind geschützt,
// der Einladungslink führt über die Anmeldung zurück zum Duell, und der
// nächtliche Lauf verlangt das CRON_SECRET.
//
// Die Regeln (Punkte, Uhr, Frist, Sichtbarkeit, Bilanz) prüfen die Vitest-Tests
// src/lib/duell.test.ts, src/lib/duell-text.test.ts und
// src/app/api/duell/duell.test.ts; die Oberfläche die Tests in
// src/components/duell/. Abrechnung, Tagesgrenzen und Rechte der Datenbank
// prüft die Probe supabase/tests/proj159_duell_probe.sql. Ein Durchlauf mit zwei
// echten Konten gehört in die Abnahme (siehe QA-Abschnitt der Spec).
// ============================================================

const DUEL = '00000000-0000-4000-8000-000000000159'
const CODE = 'AbCdEfGhIjKlMnOp'

test.describe('PROJ-159: Duell-Seiten nur mit Anmeldung', () => {
  for (const path of ['/duell', '/duell/neu', `/duell/${DUEL}`]) {
    test(`${path} leitet ohne Anmeldung zum Login`, async ({ page }) => {
      await page.goto(path)
      await expect(page).toHaveURL(/\/login/)
    })
  }

  test('Einladungslink ohne Konto führt zur Anmeldung und merkt sich das Duell', async ({ page }) => {
    await page.goto(`/duell/einladung/${CODE}`)
    await expect(page).toHaveURL(/\/login\?redirect=/)
    const redirect = new URL(page.url()).searchParams.get('redirect')
    expect(redirect).toBe(`/duell/einladung/${CODE}`)
  })
})

test.describe('PROJ-159: Duell-Schnittstellen geben ohne Anmeldung nichts preis', () => {
  const gets = ['/api/duell', '/api/duell/faecher', '/api/duell/offen', `/api/duell/${DUEL}`, `/api/duell/einladung/${CODE}`]
  for (const path of gets) {
    test(`GET ${path} → 401`, async ({ request }) => {
      const res = await request.get(path)
      expect(res.status()).toBe(401)
      expect(await res.text()).not.toMatch(/correct_option_id|invite_code|question_text/)
    })
  }

  const posts: [string, unknown][] = [
    ['/api/duell', { subject_id: DUEL }],
    [`/api/duell/${DUEL}/frage`, {}],
    [`/api/duell/${DUEL}/antwort`, { index: 0, option_id: DUEL }],
    [`/api/duell/${DUEL}/abschluss`, {}],
    [`/api/duell/einladung/${CODE}`, {}],
  ]
  for (const [path, data] of posts) {
    test(`POST ${path} → 401`, async ({ request }) => {
      const res = await request.post(path, { data })
      expect(res.status()).toBe(401)
    })
  }
})

test('PROJ-159: Nächtlicher Lauf ohne CRON_SECRET → 401', async ({ request }) => {
  const ohne = await request.get('/api/cron/duell-abrechnen')
  expect(ohne.status()).toBe(401)
  const falsch = await request.get('/api/cron/duell-abrechnen', { headers: { authorization: 'Bearer falsch' } })
  expect(falsch.status()).toBe(401)
})
