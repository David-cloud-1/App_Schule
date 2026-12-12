'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ListChecks, Pin } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminFilterEmpty, AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'
import { ladeOffene } from '@/components/checklisten/checklisten-client'
import { ladeMeine } from '@/components/leitlinien/leitlinien-client'
import { useListFilters } from '@/hooks/use-list-filters'
import { BEGRIFFE } from '@/lib/begriffe'
import { ANLAESSE } from '@/lib/leitlinien/anlaesse'
import { leitlinieHref } from '@/lib/leitlinien/adressen'
import { baueIndex, suche } from '@/lib/leitlinien/such-logik'
import { MAX_ZULETZT, type LeitlinieSuchEintrag, type MeineLeitlinien } from '@/lib/leitlinien/typen'
import { CHECKLISTEN_LISTEN } from '@/lib/checklisten/listen'
import { berechneFortschritt, checklisteHref, datumDeutsch, fortschrittText } from '@/lib/checklisten/liste'
import type { Durchlauf } from '@/lib/checklisten/katalog'
import type { ListFilterDef } from '@/lib/list-filters'

import { KEINE_TREFFER, LEITLINIEN_HINWEIS } from '@/components/leitlinien/leitlinien-hinweis'

export { KEINE_TREFFER, LEITLINIEN_HINWEIS }

/** Aufgaben („Ich möchte …“): flach, mit Pfeil */
const KARTE =
  'group flex min-h-11 items-center justify-between gap-2 rounded-xl border border-ws-line bg-ws-surface px-4 py-2.5 text-base font-medium text-ws-text transition-colors duration-200 hover:bg-ws-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green'
/** Dokumente (angeheftet, zuletzt geöffnet): kleine Chips, damit sie nicht wie Aufgaben wirken */
const CHIP =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ws-line bg-ws-surface px-4 text-sm font-medium text-ws-text transition-colors duration-200 hover:bg-ws-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green'

function Abschnitt({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <section aria-label={titel} className="space-y-2">
      <h2 className="text-base font-semibold text-ws-text">{titel}</h2>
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
        label: BEGRIFFE.gebiet,
        neutral: 'alle',
        options: [{ value: 'alle', label: 'Alle Gebiete' }, ...bereiche.map((b) => ({ value: b, label: b }))],
        mark: (v) => `${BEGRIFFE.gebiet}: ${v}`,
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
    return f.erledigt > 0 && !f.fertig ? [{ liste, text: `${fortschrittText(f)} erledigt` }] : []
  })

  const sucht = filters.query.trim() !== ''

  const spalten = (mitGebiet: boolean): AdminListColumn<(typeof treffer)[number]>[] => [
    {
      key: 'titel',
      label: 'Leitlinie',
      role: 'title',
      cell: ({ eintrag, ausschnitt }) => (
        <div className="space-y-1">
          <Link
            href={leitlinieHref(eintrag.slug)}
            className="inline-flex min-h-11 items-center gap-2 break-words font-medium text-ws-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
          >
            {eintrag.titel}
            {eintrag.checkliste && (
              <>
                <ListChecks className="size-4 shrink-0 text-ws-muted" aria-hidden />
                <span className="sr-only">(mit Checkliste)</span>
              </>
            )}
          </Link>
          {ausschnitt && (
            <p className="line-clamp-2 text-sm font-normal text-ws-muted" title={ausschnitt}>
              {ausschnitt}
            </p>
          )}
        </div>
      ),
    },
    ...(mitGebiet
      ? [{ key: 'bereich', label: BEGRIFFE.gebiet, role: 'detail' as const, cell: ({ eintrag }: (typeof treffer)[number]) => eintrag.bereich }]
      : []),
    {
      key: 'stand',
      label: 'Stand',
      role: 'detail',
      className: 'whitespace-nowrap',
      cell: ({ eintrag }) => datumDeutsch(eintrag.stand) ?? 'nicht angegeben',
    },
  ]

  // Ohne Suche: je Gebiet ein Abschnitt (statt jede Zeile mit dem Gebiet zu beschriften)
  const gruppen = useMemo(() => {
    const karte = new Map<string, typeof treffer>()
    for (const t of treffer) karte.set(t.eintrag.bereich, [...(karte.get(t.eintrag.bereich) ?? []), t])
    return [...karte.entries()].sort(([a], [b]) => a.localeCompare(b, 'de'))
  }, [treffer])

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
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {ANLAESSE.map((a) => (
              <li key={a.id}>
                <Link
                  href={a.checkliste ? checklisteHref(a.checkliste) : leitlinieHref(a.slug)}
                  className={`${KARTE} h-full`}
                >
                  <span>{a.label}</span>
                  <ArrowRight className="size-4 shrink-0 text-ws-faint transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      {!sucht && angeheftet.length > 0 && (
        <Abschnitt titel="Angeheftet">
          <ul className="flex flex-wrap gap-2">
            {angeheftet.map((e) => (
              <li key={e.slug}>
                <Link href={leitlinieHref(e.slug)} className={CHIP}>
                  <Pin className="size-3.5 shrink-0 text-ws-muted" aria-hidden />
                  <span className="break-words">{e.titel}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      {!sucht && zuletzt.length > 0 && (
        <Abschnitt titel="Zuletzt geöffnet">
          <ul className="flex flex-wrap gap-2">
            {zuletzt.map((e) => (
              <li key={e.slug}>
                <Link href={leitlinieHref(e.slug)} className={CHIP}>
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

      {treffer.length === 0 ? (
        <Abschnitt titel={sucht ? 'Treffer' : 'Alle Leitlinien'}>
          <AdminFilterEmpty title={KEINE_TREFFER} onReset={filters.reset} />
        </Abschnitt>
      ) : sucht ? (
        // Bei der Suche zählt die Rangfolge der Treffer, nicht das Gebiet
        <Abschnitt titel="Treffer">
          <AdminList label="Leitlinien" columns={spalten(true)} rows={treffer} rowKey={(t) => t.eintrag.slug} rowLabel={(t) => t.eintrag.titel} />
        </Abschnitt>
      ) : (
        <Abschnitt titel="Alle Leitlinien">
          <div className="space-y-6">
            {gruppen.map(([gebiet, zeilen]) => (
              <section key={gebiet} aria-label={gebiet} className="space-y-2">
                <h3 className="text-sm font-semibold text-ws-muted">
                  {gebiet} <span className="font-normal">({zeilen.length})</span>
                </h3>
                <AdminList label={gebiet} columns={spalten(false)} rows={zeilen} rowKey={(t) => t.eintrag.slug} rowLabel={(t) => t.eintrag.titel} />
              </section>
            ))}
          </div>
        </Abschnitt>
      )}

      <p className="max-w-prose text-sm text-ws-muted">{LEITLINIEN_HINWEIS}</p>
    </div>
  )
}
