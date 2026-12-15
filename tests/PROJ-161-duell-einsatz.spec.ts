import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-161: Duell – Einsatz
// ============================================================
// Ohne Anmeldung prüfbar: Annehmen, Ablehnen und Anlegen mit Einsatz sind
// geschützt und bewegen keine Münzen.
//
// Die Geldflüsse (Sieg, Unentschieden, Frist, Ablehnen, Grenzen, gelöschte
// Konten) prüfen supabase/tests/proj161_duell_einsatz_probe.sql (Datenbank),
// src/app/api/duell/duell.test.ts (Schnittstellen) und die Tests in
// src/components/duell/ (Oberfläche). Ein Durchlauf mit zwei echten Konten
// gehört in die Abnahme (siehe QA-Abschnitt der Spec).
// ============================================================

const DUEL = '00000000-0000-4000-8000-000000000161'

test.describe('PROJ-161: Einsatz-Schnittstellen nur mit Anmeldung', () => {
  test('„Annehmen und spielen“ → 401', async ({ request }) => {
    const res = await request.post(`/api/duell/${DUEL}/annehmen`, { data: {} })
    expect(res.status()).toBe(401)
    expect(await res.text()).not.toMatch(/stake|coin|balance/)
  })

  test('„Ablehnen“ → 401', async ({ request }) => {
    const res = await request.post(`/api/duell/${DUEL}/ablehnen`, { data: {} })
    expect(res.status()).toBe(401)
  })

  test('Duell mit Einsatz anlegen → 401', async ({ request }) => {
    const res = await request.post('/api/duell', { data: { subject_id: DUEL, mode: 'link', stake: 25 } })
    expect(res.status()).toBe(401)
  })

  test('Fächerauswahl mit Münzstand → 401 ohne Zahlen', async ({ request }) => {
    const res = await request.get('/api/duell/faecher')
    expect(res.status()).toBe(401)
    expect(await res.text()).not.toMatch(/balance|held/)
  })
})

test.describe('PROJ-161: Seiten nur mit Anmeldung', () => {
  test('Neues Duell (mit Einsatz-Auswahl) leitet ohne Anmeldung zum Login', async ({ page }) => {
    await page.goto('/duell/neu')
    await expect(page).toHaveURL(/\/login/)
  })
})
