import { hervorheben, type SuchTreffer } from '@/lib/schnellsuche'
import type { LucideIcon } from 'lucide-react'

/** Text mit hervorgehobenem Suchwort — ohne Farbe, nur Gewicht und Unterstreichung */
export function Hervorgehoben({ text, suche }: { text: string; suche: string }) {
  return (
    <>
      {hervorheben(text, suche).map((s, i) =>
        s.treffer ? (
          <mark key={i} className="bg-transparent font-bold text-ws-text underline decoration-ws-muted underline-offset-2">
            {s.text}
          </mark>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  )
}

/** Ein Inhalts-Treffer: Titel und eine ruhige Zeile, höchstens zwei Zeilen */
export function TrefferZeile({ treffer, suche, icon: Icon }: { treffer: SuchTreffer; suche: string; icon: LucideIcon }) {
  return (
    <>
      <Icon className="!size-5 shrink-0 text-ws-muted" aria-hidden />
      <span className="min-w-0 flex-1 py-1">
        <span className="line-clamp-1 break-all" title={treffer.titel}>
          <Hervorgehoben text={treffer.titel} suche={suche} />
        </span>
        {(treffer.herkunft || treffer.ausschnitt || treffer.ausgeblendet) && (
          <span className="line-clamp-1 break-all text-xs text-ws-muted">
            {treffer.ausgeblendet && <span>ausgeblendet · </span>}
            {/* Die Fundstelle zuerst: am Ende würde die gekürzte Zeile sie abschneiden */}
            {treffer.ausschnitt && <Hervorgehoben text={treffer.ausschnitt} suche={suche} />}
            {treffer.herkunft && treffer.ausschnitt && ' · '}
            {treffer.herkunft}
          </span>
        )}
      </span>
    </>
  )
}
