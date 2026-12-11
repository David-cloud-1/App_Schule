'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ListChecks, Pin, SearchX } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminEmptyState } from '@/components/admin/admin-states'
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'
import { Button } from '@/components/ui/button'
import { ladeOffene } from '@/components/checklisten/checklisten-client'
import { ladeMeine } from '@/components/leitlinien/leitlinien-client'
import { useListFilters } from '@/hooks/use-list-filters'
import { ANLAESSE } from '@/lib/leitlinien/anlaesse'
import { leitlinieHref } from '@/lib/leitlinien/adressen'
import { baueIndex, suche } from '@/lib/leitlinien/such-logik'
import { MAX_ZULETZT, type LeitlinieSuchEintrag, type MeineLeitlinien } from '@/lib/leitlinien/typen'
import { CHECKLISTEN_LISTEN } from '@/lib/checklisten/listen'
import { berechneFortschritt, checklisteHref, datumDeutsch, fortschrittText } from '@/lib/checklisten/liste'
import type { Durchlauf } from '@/lib/checklisten/katalog'
import type { ListFilterDef } from '@/lib/list-filters'

export const LEITLINIEN_HINWEIS = 'Verbindlich ist das PDF der Schulleitung.'
export const KEINE_TREFFER = 'Keine Leitlinie gefunden. Versuch ein anderes Wort oder frag die Schulleitung.'

const KARTE =
  'flex min-h-11 items-center rounded-2xl border border-ws-line bg-ws-surface p-4 text-base font-medium text-ws-text transition-colors duration-200 hover:bg-ws-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green'

function Abschnitt({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <section aria-label={titel} className="space-y-3">
      <h2 className="text-lg font-semibold text-ws-text">{titel}</h2>
      {children}
    </section>
  )
}

export function LeitlinienUebersicht({ eintraege }: { eintraege: LeitlinieSuchEintrag[] }) {
  const defs = useMemo<ListFilterDef[]>(() => {
    const bereiche = Array.from(new Set(eintraege.map((e) => e.bereich))).sort((a, b) => a.localeCompare(b, 'de'))
    return [
      {
        key: 'bereich',
        param: 'bereich',
        label: 'Bereich',
        neutral: 'alle',
        options: [{ value: 'alle', label: 'Alle Bereiche' }, ...bereiche.map((b) => ({ value: b, label: b }))],
        mark: (v) => `Bereich: ${v}`,
        parse: (v) => (bereiche.includes(v) ? v : null),
      },
    ]
  }, [eintraege])
  const filters = useListFilters(defs)
  const index = useMemo(() => baueIndex(eintraege), [eintraege])

  const treffer = useMemo(() => {
    const bereich = filters.values.bereich
    const alle = suche(index, filters.query)
    return bereich && bereich !== 'alle' ? alle.filter((t) => t.eintrag.bereich === bereich) : alle
  }, [index, filters.query, filters.values.bereich])

  // Je Person: nach dem Laden, bis dahin nichts (kein leerer Kasten, kein Fehler über die ganze Seite)
  const [meine, setMeine] = useState<MeineLeitlinien | null>(null)
  const [offen, setOffen] = useState<Durchlauf[]>([])
  const lade = useCallback(() => {
    ladeMeine().then(setMeine).catch(() => undefined)
    ladeOffene().then((r) => setOffen(r.offen)).catch(() => undefined)
  }, [])
  useEffect(lade, [lade])

  const nachSlug = useMemo(() => new Map(eintraege.map((e) => [e.slug, e])), [eintraege])
  const angeheftet = (meine?.angeheftet ?? []).flatMap((s) => nachSlug.get(s) ?? [])
  const zuletzt = (meine?.zuletzt ?? []).flatMap((s) => nachSlug.get(s) ?? []).slice(0, MAX_ZULETZT)
  const angefangen = offen.flatMap((d) => {
    const liste = CHECKLISTEN_LISTEN.find((l) => l.id === d.checkliste)
    if (!liste) return []
    const f = berechneFortschritt(liste, d.variante, d.haken)
    return f.gesamt > 0 && !f.fertig ? [{ liste, text: `${fortschrittText(f)} erledigt` }] : []
  })

  const sucht = filters.query.trim() !== ''
  const gefiltert = sucht || filters.values.bereich !== 'alle'

  const columns: AdminListColumn<(typeof treffer)[number]>[] = [
    {
      key: 'titel',
      label: 'Leitlinie',
      role: 'title',
      cell: ({ eintrag, ausschnitt }) => (
        <div className="space-y-1">
          <Link
            href={leitlinieHref(eintrag.slug)}
            className="inline-flex min-h-11 items-center break-words font-medium text-ws-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
          >
            {eintrag.titel}
          </Link>
          {ausschnitt && (
            <p className="line-clamp-2 text-sm font-normal text-ws-muted" title={ausschnitt}>
              {ausschnitt}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'checkliste',
      label: 'Checkliste',
      role: 'status',
      cell: ({ eintrag }) =>
        eintrag.checkliste ? (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-ws-line bg-ws-raised px-3 py-1 text-xs font-semibold text-ws-text">
            <ListChecks className="size-3.5" aria-hidden />
            mit Checkliste
          </span>
        ) : null,
    },
    { key: 'bereich', label: 'Bereich', role: 'detail', cell: ({ eintrag }) => eintrag.bereich },
    {
      key: 'stand',
      label: 'Stand',
      role: 'detail',
      className: 'whitespace-nowrap',
      cell: ({ eintrag }) => datumDeutsch(eintrag.stand) ?? 'nicht angegeben',
    },
  ]

  return (
    <div className="mx-auto max-w-screen-2xl space-y-8">
      <AdminPageHeader
        title="Leitlinien"
        description="Finde die Handlungsleitlinien der Schule mit deinen eigenen Worten, lies sie nach oder lade das Original herunter."
      />

      <AdminFilterBar
        defs={defs}
        filters={filters}
        search={{ placeholder: 'Wort suchen, z. B. krank, Ausflug, Zeugnis …', label: 'Leitlinien durchsuchen' }}
        resultCount={treffer.length}
        resultNoun={['Leitlinie', 'Leitlinien']}
      />

      {!sucht && (
        <Abschnitt titel="Ich möchte …">
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {ANLAESSE.map((a) => (
              <li key={a.id}>
                <Link
                  href={a.checkliste ? checklisteHref(a.checkliste) : leitlinieHref(a.slug)}
                  className={`${KARTE} h-full`}
                >
                  {a.label}
                </Link>
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      {!sucht && angeheftet.length > 0 && (
        <Abschnitt titel="Angeheftet">
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {angeheftet.map((e) => (
              <li key={e.slug}>
                <Link href={leitlinieHref(e.slug)} className={`${KARTE} gap-2`}>
                  <Pin className="size-4 shrink-0 text-ws-muted" aria-hidden />
                  <span className="break-words">{e.titel}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      {!sucht && zuletzt.length > 0 && (
        <Abschnitt titel="Zuletzt geöffnet">
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {zuletzt.map((e) => (
              <li key={e.slug}>
                <Link href={leitlinieHref(e.slug)} className={KARTE}>
                  <span className="break-words">{e.titel}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      {!sucht && angefangen.length > 0 && (
        <Abschnitt titel="Angefangen">
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {angefangen.map(({ liste, text }) => (
              <li key={liste.id}>
                <Link href={checklisteHref(liste.id)} className={`${KARTE} flex-col items-start justify-center gap-1`}>
                  <span className="break-words">{liste.titel}</span>
                  <span className="text-sm font-normal text-ws-muted">{text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      <Abschnitt titel={sucht ? 'Treffer' : 'Alle Leitlinien'}>
        {treffer.length === 0 ? (
          <AdminEmptyState
            icon={SearchX}
            title={KEINE_TREFFER}
            action={
              gefiltert ? (
                <Button
                  variant="outline"
                  onClick={filters.reset}
                  className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text"
                >
                  Suche zurücksetzen
                </Button>
              ) : undefined
            }
          />
        ) : (
          <AdminList label="Leitlinien" columns={columns} rows={treffer} rowKey={(t) => t.eintrag.slug} rowLabel={(t) => t.eintrag.titel} />
        )}
      </Abschnitt>

      <p className="max-w-prose text-sm text-ws-muted">{LEITLINIEN_HINWEIS}</p>
    </div>
  )
}
