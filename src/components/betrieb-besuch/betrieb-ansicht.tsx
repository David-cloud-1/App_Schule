'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { LocateFixed, ZoomIn, ZoomOut } from 'lucide-react'
import { BetriebWelt, type FigurAnzeige, type PlatziertesItem } from '@/components/betrieb-welt'
import { weltGrenzen } from '@/lib/betrieb-welt'
import { ausschnittVon, bildschirmZuWelt, klammern, startKamera, verschiebe, zoomUm, type Kamera } from '@/lib/betrieb-kamera'
import { planeFiguren } from '@/lib/betrieb-figuren'
import { laeuft, schluessel, schritt, waehleStart, type Richtung, type Wanderer } from '@/lib/betrieb-wandern'
import type { BetriebStand } from '@/lib/betrieb-stand'

const FIGUREN_TAKT_MS = 125
const ZOOM_SCHRITT = 1.35
const blickVon = (r: Richtung): 'links' | 'rechts' => (r === 'se' || r === 'ne' ? 'rechts' : 'links')

interface BetriebAnsichtProps {
  departmentCode: string
  stand: BetriebStand
  ariaLabel: string
}

/**
 * Die Welt einer anderen Person (PROJ-162): Verschieben und Zoomen, dazu die
 * laufenden Figuren (PROJ-37). Bewusst ohne Auswahl, Lager, Platzieren und
 * Tippen auf Tiere — das ist nur zum Ansehen. Der eigene Betrieb (`/betrieb`)
 * hat seine Kamera weiterhin selbst; beide benutzen dieselben Rechenbausteine
 * aus `betrieb-kamera`, `betrieb-figuren` und `betrieb-wandern`.
 */
export function BetriebAnsicht({ departmentCode, stand, ariaLabel }: BetriebAnsichtProps) {
  const [kamera, setKamera] = useState<Kamera | null>(null)
  const [groesse, setGroesse] = useState({ w: 360, h: 420 })
  const [figuren, setFiguren] = useState<FigurAnzeige[]>([])
  const wanderer = useRef(new Map<string, Wanderer>())
  const signatur = useRef('')
  const fensterRef = useRef<HTMLDivElement>(null)
  const zeiger = useRef(new Map<number, { x: number; y: number }>())

  const seite = stand.seite
  const grenzen = useMemo(() => weltGrenzen(seite), [seite])
  const aktuelleKamera = useMemo(() => klammern(kamera ?? startKamera(grenzen), grenzen), [kamera, grenzen])
  const ausschnitt = useMemo(() => ausschnittVon(aktuelleKamera, grenzen, groesse.w / groesse.h), [aktuelleKamera, grenzen, groesse])
  const live = useRef({ ausschnitt, grenzen })
  useEffect(() => {
    live.current = { ausschnitt, grenzen }
  })

  useEffect(() => {
    const el = fensterRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) setGroesse({ w: r.width, h: r.height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const items = useMemo(() => stand.items, [stand])
  const gesetzt = useMemo(() => items.filter((i) => i.x !== null && i.y !== null && !i.lebewesen), [items])
  const platziert: PlatziertesItem[] = gesetzt.map((i) => ({
    id: i.id,
    name: i.name,
    iconKey: i.icon_key,
    x: i.x as number,
    y: i.y as number,
    rarity: i.rarity,
  }))
  const plan = useMemo(
    () => planeFiguren(departmentCode, items.map((i) => ({ id: i.id, name: i.name, icon_key: i.icon_key, x: i.x, y: i.y }))),
    [items, departmentCode],
  )
  const blockiert = useMemo(() => new Set(gesetzt.map((i) => schluessel(i.x as number, i.y as number))), [gesetzt])

  // Figuren: Tiere, Gäste, Personal laufen herum, wie beim Besitzer
  useEffect(() => {
    const reduziert = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const aktiv = wanderer.current
    const ids = new Set(plan.map((f) => f.id))
    for (const id of [...aktiv.keys()]) if (!ids.has(id)) aktiv.delete(id)
    for (const f of plan) {
      const w = aktiv.get(f.id)
      if (w) w.heimat = f.heimat
      else {
        const neu = waehleStart(f.id, f.seed, seite, blockiert, f.heimat)
        if (neu) aktiv.set(f.id, neu)
      }
    }
    const zeige = () => {
      const liste: FigurAnzeige[] = plan.flatMap((f) => {
        const w = aktiv.get(f.id)
        return w ? [{ id: f.id, art: f.art, x: w.x, y: w.y, blick: blickVon(w.richtung), phase: w.phase, laeuft: laeuft(w), tier: f.tier }] : []
      })
      const sig = liste.map((f) => `${f.id}:${f.x.toFixed(2)},${f.y.toFixed(2)},${f.blick},${f.phase}`).join('|')
      if (sig === signatur.current) return
      signatur.current = sig
      setFiguren(liste)
    }
    zeige()
    if (reduziert || plan.length === 0) return

    let letzte = performance.now()
    const timer = setInterval(() => {
      const jetzt = performance.now()
      if (document.hidden) {
        letzte = jetzt
        return
      }
      const dt = jetzt - letzte
      letzte = jetzt
      for (const f of plan) {
        const w = aktiv.get(f.id)
        if (w) schritt(w, dt, seite, blockiert)
      }
      zeige()
    }, FIGUREN_TAKT_MS)
    return () => clearInterval(timer)
  }, [plan, blockiert, seite])

  // Gesten: Verschieben und Zoomen
  const runter = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    zeiger.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  const bewegt = (e: React.PointerEvent) => {
    const alt = zeiger.current.get(e.pointerId)
    const el = fensterRef.current
    if (!alt || !el) return
    const r = el.getBoundingClientRect()
    const { ausschnitt: a, grenzen: g } = live.current
    const neu = { x: e.clientX, y: e.clientY }
    if (zeiger.current.size >= 2) {
      const andere = [...zeiger.current.entries()].find(([id]) => id !== e.pointerId)?.[1]
      if (andere) {
        const vorher = Math.hypot(alt.x - andere.x, alt.y - andere.y)
        const nachher = Math.hypot(neu.x - andere.x, neu.y - andere.y)
        if (vorher > 0 && nachher > 0) {
          const mitte = bildschirmZuWelt((neu.x + andere.x) / 2, (neu.y + andere.y) / 2, r, a)
          setKamera((k) => zoomUm(k ?? startKamera(g), nachher / vorher, mitte.x, mitte.y, g))
        }
      }
    } else {
      const skala = a.w / r.width
      setKamera((k) => verschiebe(k ?? startKamera(g), -(neu.x - alt.x) * skala, -(neu.y - alt.y) * skala, g))
    }
    zeiger.current.set(e.pointerId, neu)
  }
  const hoch = (e: React.PointerEvent) => {
    zeiger.current.delete(e.pointerId)
  }

  useEffect(() => {
    const el = fensterRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const { ausschnitt: a, grenzen: g } = live.current
      const w = bildschirmZuWelt(e.clientX, e.clientY, el.getBoundingClientRect(), a)
      setKamera((k) => zoomUm(k ?? startKamera(g), Math.exp(-e.deltaY * 0.0016), w.x, w.y, g))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const zoomKnopf = (faktor: number) =>
    setKamera((k) => {
      const kk = k ?? startKamera(grenzen)
      return zoomUm(kk, faktor, kk.cx, kk.cy, grenzen)
    })

  return (
    <div
      ref={fensterRef}
      onPointerDown={runter}
      onPointerMove={bewegt}
      onPointerUp={hoch}
      onPointerCancel={hoch}
      className="relative h-[52vh] min-h-[280px] max-h-[540px] w-full overflow-hidden rounded-2xl border border-[#4B5563] bg-[#7fd24f] touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <BetriebWelt
        departmentCode={departmentCode}
        seite={seite}
        items={platziert}
        className="block w-full h-full"
        ariaLabel={ariaLabel}
        viewBox={`${ausschnitt.x} ${ausschnitt.y} ${ausschnitt.w} ${ausschnitt.h}`}
        figuren={figuren}
      />
      <div className="absolute top-2 right-2 flex flex-col gap-2">
        {[
          { icon: ZoomIn, label: 'Hineinzoomen', aktion: () => zoomKnopf(ZOOM_SCHRITT) },
          { icon: ZoomOut, label: 'Herauszoomen', aktion: () => zoomKnopf(1 / ZOOM_SCHRITT) },
          { icon: LocateFixed, label: 'Zentrieren', aktion: () => setKamera(startKamera(grenzen)) },
        ].map(({ icon: Icon, label, aktion }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={aktion}
            className="w-11 h-11 rounded-full bg-[#111827]/80 text-[#F9FAFB] flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          >
            <Icon className="w-5 h-5" />
          </button>
        ))}
      </div>
    </div>
  )
}
