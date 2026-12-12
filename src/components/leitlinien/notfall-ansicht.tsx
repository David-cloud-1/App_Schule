import Link from 'next/link'
import { AlertTriangle, ListChecks, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SEKRETARIAT_NUMMER, THV_NUMMER, NOTRUF_NUMMER, telHref, type NotfallInhalt } from '@/lib/leitlinien/notfall'
import { leitlinieCheckHref } from '@/lib/leitlinien/adressen'
import { datumDeutsch } from '@/lib/checklisten/liste'

/**
 * Notfall-Ansicht (PROJ-124): große Schrift, kurze nummerierte Schritte, wählbare Nummern.
 * Der Text kommt unverändert aus der Leitlinie; es gibt keine Haken und nichts wird gespeichert.
 */
export function NotfallAnsicht({
  inhalt,
  stand,
  geaendert,
  slug,
}: {
  inhalt: NotfallInhalt
  stand: string | null
  geaendert: boolean
  slug: string
}) {
  const anruf =
    'min-h-14 w-full justify-start gap-3 rounded-2xl px-5 text-lg font-semibold sm:w-auto sm:min-w-64'
  return (
    <div className="max-w-3xl space-y-8 text-lg leading-relaxed text-ws-text">
      {geaendert && (
        <p role="alert" className="flex gap-2 rounded-xl border border-ws-orange/30 bg-ws-orange/15 p-3 text-base text-ws-orange">
          <AlertTriangle className="mt-1 size-5 shrink-0" aria-hidden />
          <span>Der Text dieser Leitlinie hat sich geändert. Bitte im Original prüfen. Verbindlich ist das PDF der Schulleitung.</span>
        </p>
      )}

      <section aria-label="Anrufen" className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button asChild className={`${anruf} bg-ws-red text-ws-on-accent hover:bg-ws-red-hover`}>
            <a href={telHref(NOTRUF_NUMMER)} aria-label={`Notruf ${NOTRUF_NUMMER} anrufen`}>
              <Phone className="size-6" aria-hidden />
              Notruf {NOTRUF_NUMMER}
            </a>
          </Button>
          <Button asChild variant="outline" className={`${anruf} border-ws-muted bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text`}>
            <a href={telHref(SEKRETARIAT_NUMMER)} aria-label={`Sekretariat anrufen, ${SEKRETARIAT_NUMMER}`}>
              <Phone className="size-6" aria-hidden />
              Sekretariat {SEKRETARIAT_NUMMER}
            </a>
          </Button>
          <Button asChild variant="outline" className={`${anruf} border-ws-muted bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text`}>
            <a href={telHref(THV_NUMMER)} aria-label={`Technische Hausverwaltung anrufen, ${THV_NUMMER}`}>
              <Phone className="size-6" aria-hidden />
              THV {THV_NUMMER}
            </a>
          </Button>
        </div>
        <p className="text-base text-ws-muted">
          Die THV ersetzt das Sekretariat, wenn dort niemand erreichbar ist. Nummern laut Leitlinie, Stand: {datumDeutsch(stand) ?? 'nicht angegeben'}.
        </p>
      </section>

      <section aria-labelledby="notfall-akut" className="space-y-3">
        <h2 id="notfall-akut" className="text-2xl font-bold tracking-tight">
          Akute Notfälle
        </h2>
        <ol className="list-decimal space-y-3 pl-8 marker:font-bold marker:text-ws-text">
          {inhalt.schritte.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="notfall-med" className="space-y-3">
        <h2 id="notfall-med" className="text-2xl font-bold tracking-tight">
          Abgabe Medikamente
        </h2>
        <ul className="list-disc space-y-3 pl-8 marker:text-ws-muted">
          {inhalt.medikamente.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="notfall-epi" className="space-y-3">
        <h2 id="notfall-epi" className="text-2xl font-bold tracking-tight">
          Erste Hilfe bei epileptischem Anfall
        </h2>
        <ol className="list-decimal space-y-3 pl-8 marker:font-bold marker:text-ws-text">
          {inhalt.epilepsie.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="notfall-chron" className="space-y-3 border-t border-ws-line pt-6">
        <h2 id="notfall-chron" className="text-2xl font-bold tracking-tight">
          Schwere chronische Erkrankungen
        </h2>
        <ul className="list-disc space-y-2 pl-8 marker:text-ws-muted">
          {inhalt.chronisch.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
        <Button asChild variant="outline" className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text print:hidden">
          <Link href={leitlinieCheckHref(slug, 'chronische-erkrankung-melden')}>
            <ListChecks className="mr-2 size-4" aria-hidden />
            Checkliste öffnen: Schwere chronische Erkrankung erfassen
          </Link>
        </Button>
      </section>

      <p className="text-sm text-ws-muted">{inhalt.einleitung}</p>
    </div>
  )
}
