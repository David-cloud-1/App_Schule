'use client'

import { useMemo } from 'react'
import { AlertTriangle, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import type { EditorBefund, Struktur } from '@/lib/werkzeugkiste-editor'
import { findeFundstelle } from '@/lib/werkzeugkiste-fundstelle'
import { VORSCHLAEGE } from '@/components/werkzeugkiste/editor/bedien-woerter'

/**
 * PROJ-156: Verbesserungsvorschläge in der Gliederung. Zugeklappt eine schmale Zeile; jeder Vorschlag sagt,
 * was zu tun ist, springt per Klick zur Stelle und lässt sich mit „Passt so“ für dieses Material ausblenden.
 * Ohne Vorschläge gibt es keinen Kasten (kein „0 Vorschläge“).
 */
export function VorschlaegeKasten({
  befunde,
  struktur,
  onSpringe,
  onPasstSo,
}: {
  befunde: EditorBefund[] | null
  struktur: Struktur
  onSpringe: (b: EditorBefund) => void
  onPasstSo?: (b: EditorBefund) => void
}) {
  const liste = useMemo(() => (befunde ?? []).map((b) => ({ b, f: findeFundstelle(b, struktur) })), [befunde, struktur])
  if (liste.length === 0) return null
  return (
    <Collapsible className="rounded-xl border border-ws-orange/30 bg-ws-orange/10" data-testid="vorschlaege">
      <CollapsibleTrigger className="group flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-semibold text-ws-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green">
        <AlertTriangle className="size-4 shrink-0" aria-hidden />
        {VORSCHLAEGE.titel(liste.length)}
        <ChevronDown className="ml-auto size-4 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="space-y-1 px-2 pb-2 text-sm">
          {liste.map(({ b, f }, i) => (
            <li key={`${i}-${b.text}`} className="flex items-start gap-1 rounded-lg bg-ws-surface">
              <button
                type="button"
                onClick={() => onSpringe(b)}
                title={`${VORSCHLAEGE.hinspringen}: ${b.text}`}
                className="min-h-11 min-w-0 flex-1 rounded-lg px-2 py-1.5 text-left text-ws-text hover:bg-ws-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
              >
                <span className={cn('mr-1.5 font-semibold', b.schwere === 'hoch' ? 'text-ws-red' : 'text-ws-orange')}>
                  {b.schwere === 'hoch' ? 'Wichtig:' : 'Hinweis:'}
                </span>
                {f.satz}
              </button>
              {onPasstSo && (
                <Button
                  type="button"
                  variant="outline"
                  className="my-1 mr-1 min-h-9 shrink-0 rounded-lg border-ws-line px-2 text-xs text-ws-muted hover:bg-ws-raised hover:text-ws-text"
                  onClick={() => onPasstSo(b)}
                  title={VORSCHLAEGE.passtSoLang}
                  aria-label={`${VORSCHLAEGE.passtSo}: ${f.satz}`}
                >
                  {VORSCHLAEGE.passtSo}
                </Button>
              )}
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  )
}
