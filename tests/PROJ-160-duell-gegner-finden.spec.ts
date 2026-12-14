import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-160: Duell – Gegner finden
// ============================================================
// Ohne Anmeldung prüfbar: die neuen Schnittstellen (offene Herausforderungen,
// Gegner suchen, Schalter im Profil) sind geschützt und geben nichts preis.
//
// Zufallsgegner, offene Herausforderung, Suche und Schalter prüfen die
// Vitest-Tests src/app/api/duell/duell.test.ts und src/lib/duell.test.ts,
// die Oberfläche die Tests in src/components/duell/ und
// src/components/leaderboard-entry.test.tsx. Ein Durchlauf mit zwei echten
// Konten gehört in die Abnahme (siehe QA-Abschnitt der Spec).
// ============================================================

const DUEL = '00000000-0000-4000-8000-000000000160'

test.describe('PROJ-160: Neue Duell-Schnittstellen nur mit Anmeldung', () => {
  for (const path of ['/api/duell/herausforderungen', '/api/duell/gegner', '/api/duell/gegner?q=lena', `/api/duell/gegner?id=${DUEL}`]) {
    test(`GET ${path} → 401 ohne Namen`, async ({ request }) => {
      const res = await request.get(path)
      expect(res.status()).toBe(401)
      expect(await res.text()).not.toMatch(/challenger_name|user_id|people/)
    })
  }

  test('POST offene Herausforderung annehmen → 401', async ({ request }) => {
    const res = await request.post(`/api/duell/herausforderungen/${DUEL}`, { data: {} })
    expect(res.status()).toBe(401)
  })

  test('Zufallsgegner und offene Herausforderung anlegen → 401', async ({ request }) => {
    for (const mode of ['random', 'open']) {
      const res = await request.post('/api/duell', { data: { subject_id: DUEL, mode } })
      expect(res.status()).toBe(401)
    }
  })

  test('Schalter „Andere dürfen mich herausfordern“ → 401', async ({ request }) => {
    const res = await request.patch('/api/profile/duelle', { data: { allowed: false } })
    expect(res.status()).toBe(401)
  })
})

test.describe('PROJ-160: Seiten nur mit Anmeldung', () => {
  test('Herausfordern aus der Rangliste leitet ohne Anmeldung zum Login', async ({ page }) => {
    await page.goto(`/duell/neu?gegner=${DUEL}`)
    await expect(page).toHaveURL(/\/login/)
  })
})
