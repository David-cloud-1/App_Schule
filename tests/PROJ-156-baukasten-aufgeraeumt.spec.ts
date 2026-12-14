import { test, expect } from '@playwright/test'

// ============================================================
// PROJ-156: Baukasten aufgeräumt
// ============================================================
// Ohne Anmeldung prüfbar: „Passt so“ und das Speichern des Entwurfs lehnen ab
// und verraten nichts. Menü, Statuszeile, Vorschläge, Gliederung und
// Block-Leiste prüfen die Vitest-Tests (baukasten-editor.test.tsx,
// vorschau-skript.test.ts, werkzeugkiste-fundstelle.test.ts, editor.test.ts).
// ============================================================

const MATERIAL = '00000000-0000-4000-8000-000000000156'
const HINWEIS = { titel: 'Du-Form statt Sie-Form', ort: 'kapitel', abdruck: 'abc123' }

test('„Passt so“ ohne Anmeldung ergibt 401 und verrät nichts', async ({ request }) => {
  const res = await request.put(`/api/admin/werkzeugkiste/ablaeufe/${MATERIAL}/editor/hinweise`, {
    data: { aktion: 'ausblenden', hinweis: HINWEIS },
  })
  expect([401, 403]).toContain(res.status())
  expect(await res.text()).not.toMatch(/ausgeblendete_hinweise|fassung_fingerabdruecke|owner_id/)
})

test('Entwurf speichern ohne Anmeldung ergibt 401', async ({ request }) => {
  const res = await request.put(`/api/admin/werkzeugkiste/ablaeufe/${MATERIAL}/editor`, {
    data: { struktur: { cover: {}, chapters: [] }, stand: null },
  })
  expect([401, 403]).toContain(res.status())
})
