import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { ErsteSchritteCard } from '@/components/admin/erste-schritte-card'
import { ErsteSchritteEinblenden } from '@/components/admin/erste-schritte-einblenden'
import { HILFE_KNOPF_ID } from '@/components/admin/hilfe/hilfe-knopf'
import { setzeFragenMeldungZurueck, useMeldeFragenAngesehen } from '@/components/admin/use-erste-schritte'
import { WeitermachenCard } from '@/components/admin/weitermachen-card'
import { mockViewport, renderInWorkspace } from '@/components/admin/workspace-test-utils'
import { parseErsteSchritte, schrittZeilen, SCHRITT_IDS, type ErsteSchritteStand, type SchrittId } from '@/lib/erste-schritte'
import { parseWeitermachen } from '@/lib/weitermachen'

const toastMock = vi.hoisted(() => Object.assign(vi.fn(() => 't1'), { success: vi.fn(), error: vi.fn(), dismiss: vi.fn() }))
vi.mock('sonner', () => ({ toast: toastMock }))

const stand = (erledigt: SchrittId[] = [], extra: Partial<ErsteSchritteStand> = {}, ids: readonly SchrittId[] = SCHRITT_IDS): ErsteSchritteStand => ({
  ausgeblendet: false,
  testlaufNachweisId: null,
  testlaufHindernis: null,
  schritte: ids.map((id) => ({ id, erledigt: erledigt.includes(id) })),
  ...extra,
})

/** Server-Attrappe mit gemerktem Stand */
function server(anfang: unknown, { postOk = true } = {}) {
  let aktuell = anfang as ErsteSchritteStand
  const posts: string[] = []
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const { aktion } = JSON.parse(String(init.body))
      posts.push(aktion)
      if (postOk && aktion !== 'fragen-angesehen') aktuell = { ...aktuell, ausgeblendet: aktion === 'ausblenden' }
      return { ok: postOk, json: async () => ({}) }
    }
    return { ok: true, json: async () => aktuell }
  })
  vi.stubGlobal('fetch', fetchMock)
  return { fetchMock, posts }
}

const karte = () => screen.findByRole('region', { name: 'Erste Schritte' })

beforeEach(() => {
  mockViewport(1440)
  vi.clearAllMocks()
  setzeFragenMeldungZurueck()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Erste Schritte: Zeilen (PROJ-140)', () => {
  it('sperrt „Als Azubi ausprobieren“ ohne Nachweis und nennt die Schrittnummer je Rolle', () => {
    const lehrkraft = schrittZeilen(stand())
    expect(lehrkraft.find((z) => z.id === 'ausprobieren')).toMatchObject({ href: null, hinweis: 'Erst nach Schritt 3.' })
    const verwaltung = schrittZeilen(stand([], {}, SCHRITT_IDS.slice(1)))
    expect(verwaltung).toHaveLength(4)
    expect(verwaltung.find((z) => z.id === 'ausprobieren')?.hinweis).toBe('Erst nach Schritt 2.')
  })

  it('führt zum neuesten möglichen Nachweis, und ohne ihn nach gelöschtem Nachweis zurück zum Anlegen', () => {
    expect(schrittZeilen(stand(['nachweis'], { testlaufNachweisId: 'a1' }))[3].href).toBe('/admin/leistungsnachweise/a1')
    expect(schrittZeilen(stand(['nachweis']))[3].hinweis).toBe('Lege erst einen Nachweis an.')
    expect(schrittZeilen(stand(['nachweis', 'ausprobieren']))[3].href).toBe('/admin/leistungsnachweise')
  })

  it('sagt bei nur geschlossenen Nachweisen, warum Schritt 4 nicht geht', () => {
    const zeile = schrittZeilen(stand(['nachweis'], { testlaufHindernis: 'geschlossen' }))[3]
    expect(zeile).toMatchObject({ href: null, hinweis: 'Bei geschlossenen Nachweisen geht kein Testlauf. Lege einen neuen an.' })
  })

  it('führt zum Nachweis ohne Fragen und sagt, was fehlt', () => {
    const zeile = schrittZeilen(stand(['nachweis'], { testlaufNachweisId: 'a2', testlaufHindernis: 'ohne-fragen' }))[3]
    expect(zeile).toMatchObject({ href: '/admin/leistungsnachweise/a2', hinweis: 'Dein Nachweis braucht zuerst mindestens eine Frage.' })
  })

  it('hebt den nächsten offenen Schritt hervor, den man auch machen kann', () => {
    const z = schrittZeilen(stand(['faecher', 'fragen', 'nachweis']))
    expect(z.filter((x) => x.naechster).map((x) => x.id)).toEqual(['material'])
  })

  it('nimmt nur einen vollständig lesbaren Stand an', () => {
    expect(parseErsteSchritte(stand())).not.toBeNull()
    for (const kaputt of [null, {}, { ...stand(), ausgeblendet: 'nein' }, { ...stand(), schritte: [{ id: 'neu', erledigt: true }] }, { ...stand(), schritte: [] }, { ...stand(), testlaufHindernis: 'neu' }]) {
      expect(parseErsteSchritte(kaputt)).toBeNull()
    }
  })
})

describe('Erste Schritte: Karte', () => {
  it('zeigt Fortschritt in Worten, nur Umriss-Knöpfe und erledigte Schritte anklickbar', async () => {
    server(stand(['faecher', 'fragen']))
    renderInWorkspace(<ErsteSchritteCard />, { role: 'teacher' })
    const region = await karte()
    expect(region).toHaveTextContent('2 von 5 erledigt')
    expect(region.innerHTML).not.toContain('bg-ws-green ')
    expect(within(region).getByRole('link', { name: 'Lerninhalte: Fragen ansehen' })).toHaveAttribute('href', '/admin/inhalte')
    expect(within(region).getAllByText('(erledigt)')).toHaveLength(2)
    expect(within(region).getByText('Als Nächstes')).toBeInTheDocument()
  })

  it('sagt „Geschafft!“ und verschwindet mit „Schließen“ ohne Rückgängig', async () => {
    const s = server(stand([...SCHRITT_IDS]))
    renderInWorkspace(<ErsteSchritteCard />, { role: 'teacher' })
    expect(await karte()).toHaveTextContent('Geschafft!')
    expect(screen.queryByRole('button', { name: 'Ausblenden' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Schließen' }))
    expect(screen.queryByRole('region')).toBeNull()
    await waitFor(() => expect(s.posts).toEqual(['ausblenden']))
    expect(toastMock).not.toHaveBeenCalled()
  })

  it('blendet sofort aus und holt die Karte mit „Rückgängig“ zurück', async () => {
    const s = server(stand())
    renderInWorkspace(<ErsteSchritteCard />, { role: 'teacher' })
    await karte()
    fireEvent.click(screen.getByRole('button', { name: 'Ausblenden' }))
    expect(screen.queryByRole('region')).toBeNull()
    const optionen = (toastMock.mock.calls[0] as unknown as [string, { action: { label: string; onClick: () => void } }])[1]
    expect(optionen.action.label).toBe('Rückgängig')
    optionen.action.onClick()
    expect(await karte()).toBeInTheDocument()
    expect(s.posts).toEqual(['ausblenden', 'einblenden'])
  })

  it.each([
    ['Ausblenden', [] as SchrittId[]],
    ['Schließen', [...SCHRITT_IDS]],
  ])('setzt den Fokus nach „%s“ auf den Hilfe-Knopf', async (name, erledigt) => {
    server(stand(erledigt))
    renderInWorkspace(
      <>
        <button id={HILFE_KNOPF_ID}>Hilfe</button>
        <ErsteSchritteCard />
      </>,
      { role: 'teacher' },
    )
    await karte()
    const knopf = screen.getByRole('button', { name })
    knopf.focus()
    fireEvent.click(knopf)
    expect(screen.getByRole('button', { name: 'Hilfe' })).toHaveFocus()
  })

  it('bringt die Karte zurück und meldet es, wenn Ausblenden scheitert', async () => {
    server(stand(), { postOk: false })
    renderInWorkspace(<ErsteSchritteCard />, { role: 'teacher' })
    await karte()
    fireEvent.click(screen.getByRole('button', { name: 'Ausblenden' }))
    expect(await karte()).toBeInTheDocument()
    expect(toastMock.error).toHaveBeenCalled()
    expect(toastMock.dismiss).toHaveBeenCalledWith('t1')
  })

  it('fehlt, wenn ausgeblendet, unlesbar oder nicht ladbar', async () => {
    for (const antwort of [stand([], { ausgeblendet: true }), { quatsch: 1 }]) {
      const s = server(antwort)
      renderInWorkspace(<ErsteSchritteCard />, { role: 'teacher' })
      await waitFor(() => expect(s.fetchMock).toHaveBeenCalled())
      expect(screen.queryByRole('region')).toBeNull()
      cleanup()
    }
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    renderInWorkspace(<ErsteSchritteCard />, { role: 'teacher' })
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('fragt beim Zurückkehren in den Tab neu', async () => {
    const s = server(stand())
    renderInWorkspace(<ErsteSchritteCard />, { role: 'teacher' })
    await karte()
    document.dispatchEvent(new Event('visibilitychange'))
    await waitFor(() => expect(s.fetchMock).toHaveBeenCalledTimes(2))
  })

  it('zeigt dem Super-Admin nichts und fragt nicht einmal', () => {
    const s = server(stand([], { ausgeblendet: true }))
    renderInWorkspace(
      <>
        <ErsteSchritteCard />
        <ErsteSchritteEinblenden onEingeblendet={() => {}} />
      </>,
      { role: 'admin' },
    )
    expect(s.fetchMock).not.toHaveBeenCalled()
  })
})

describe('Erste Schritte: Hilfe und Meldung', () => {
  it('bietet „wieder einblenden“ nur bei ausgeblendeter Karte und bringt sie zurück', async () => {
    const s = server(stand([...SCHRITT_IDS], { ausgeblendet: true }))
    const fertig = vi.fn()
    renderInWorkspace(
      <>
        <ErsteSchritteCard />
        <ErsteSchritteEinblenden onEingeblendet={fertig} />
      </>,
      { role: 'teacher' },
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Erste Schritte wieder einblenden' }))
    expect(await karte()).toHaveTextContent('Geschafft!')
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Erste Schritte wieder einblenden' })).toBeNull())
    expect(fertig).toHaveBeenCalled()
    expect(s.posts).toEqual(['einblenden'])
  })

  function Lerninhalte() {
    useMeldeFragenAngesehen()
    return null
  }

  it('meldet „Fragen angesehen“ nur einmal, nie für den Super-Admin', async () => {
    const s = server(stand())
    renderInWorkspace(<Lerninhalte />, { role: 'admin' })
    cleanup()
    renderInWorkspace(<Lerninhalte />, { role: 'teacher' })
    await waitFor(() => expect(s.posts).toEqual(['fragen-angesehen']))
    cleanup()
    renderInWorkspace(<Lerninhalte />, { role: 'teacher' })
    expect(s.posts).toEqual(['fragen-angesehen'])
  })

  it('liest den Stand erst, wenn die Meldung gespeichert ist', async () => {
    let gespeichert!: () => void
    const reihenfolge: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        await new Promise<void>((r) => (gespeichert = r))
        reihenfolge.push('gespeichert')
        return { ok: true, json: async () => ({}) }
      }
      reihenfolge.push('gelesen')
      return { ok: true, json: async () => stand(['fragen']) }
    }))
    renderInWorkspace(<Lerninhalte />, { role: 'teacher' })
    cleanup()
    renderInWorkspace(<ErsteSchritteCard />, { role: 'teacher' })
    await waitFor(() => expect(gespeichert).toBeDefined())
    expect(reihenfolge).toEqual([])
    gespeichert()
    await karte()
    expect(reihenfolge[0]).toBe('gespeichert')
  })

  it('meldet nach einem Fehlschlag beim nächsten Öffnen noch einmal', async () => {
    const s = server(stand(), { postOk: false })
    renderInWorkspace(<Lerninhalte />, { role: 'teacher' })
    await waitFor(() => expect(s.posts).toHaveLength(1))
    await new Promise((r) => setTimeout(r, 0))
    cleanup()
    renderInWorkspace(<Lerninhalte />, { role: 'teacher' })
    await waitFor(() => expect(s.posts).toHaveLength(2))
  })
})

describe('Weitermachen', () => {
  const eintrag = (i: number, extra = {}) => ({
    art: 'nachweis',
    id: `a${i}`,
    titel: `Nachweis ${i}`,
    zuletzt: new Date(Date.now() - i * 86_400_000).toISOString(),
    href: `/admin/leistungsnachweise/a${i}`,
    ...extra,
  })

  it('ordnet neueste zuerst, nimmt höchstens vier und wirft Unlesbares und fremde Ziele weg', () => {
    const liste = parseWeitermachen({
      eintraege: [eintrag(5), eintrag(1), eintrag(3), eintrag(2), eintrag(4), eintrag(0, { href: 'https://boese.de' }), eintrag(0, { art: 'x' }), null],
    })
    expect(liste.map((e) => e.id)).toEqual(['a1', 'a2', 'a3', 'a4'])
    expect(parseWeitermachen({})).toEqual([])
    expect(parseWeitermachen(null)).toEqual([])
  })

  it('zeigt Titel, Art und Zeit in einem Link', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ eintraege: [eintrag(1)] }) }))
    renderInWorkspace(<WeitermachenCard />)
    const link = await screen.findByRole('link')
    expect(link).toHaveAttribute('href', '/admin/leistungsnachweise/a1')
    expect(link).toHaveTextContent('Nachweis 1')
    expect(link).toHaveTextContent('Nachweis im Entwurf · gestern')
    expect(screen.getByText('Nachweis 1')).toHaveAttribute('title', 'Nachweis 1')
  })

  it.each([
    ['leer', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ eintraege: [] }) })],
    ['fehlerhaft', vi.fn().mockResolvedValue({ ok: false })],
    ['offline', vi.fn().mockRejectedValue(new Error('offline'))],
  ])('fehlt ganz, wenn %s', async (_, fetchMock) => {
    vi.stubGlobal('fetch', fetchMock)
    renderInWorkspace(<WeitermachenCard />)
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(screen.queryByRole('region')).toBeNull()
  })
})
