'use client'

import { useId, useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { Feld, Liste, liste, s, type FormProps } from '@/components/werkzeugkiste/editor/formular-bausteine'
import { AuswahlFormular, LueckenFormular, RechenFormular, RichtigFalschFormular } from '@/components/werkzeugkiste/editor/editor-formulare'
import { FreitextFormular, ReihenfolgeFormular, ZuordnenFormular, alsZeit, ausZeit } from '@/components/werkzeugkiste/editor/editor-formulare-katalog'
import { KatalogDialog } from '@/components/werkzeugkiste/editor/katalog-dialog'
import { merkeZuletzt } from '@/lib/werkzeugkiste-katalog'
import type { Block } from '@/lib/werkzeugkiste-editor'
import {
  VIDEO_ARTEN,
  VIDEO_KATALOG,
  artName,
  neueVideoFrage,
  videoArt,
  videoHinweise,
  wechsleVideoFrage,
  type VideoArt,
} from '@/lib/werkzeugkiste-video-fragen'

/**
 * „Video mit Fragen“ (PROJ-128): Jede Frage hat einen Zeitpunkt und den Aufgabentyp,
 * den die Lehrkraft wählt. Der Körper einer Frage ist das Formular desselben Typs als eigener Block.
 * Aufbau wie der Kapiteltest: gefilterter Katalog zum Hinzufügen, Typ je Frage änderbar.
 */

/** Formular des Typs; der Zeitpunkt bleibt dabei unberührt erhalten */
function FrageKoerper({ frage, setze }: { frage: Block; setze: (f: Block) => void }) {
  const art = videoArt(frage)
  const p = { block: frage, onChange: (b: Block) => setze(b) }
  switch (art) {
    case 'auswahl':
      return <AuswahlFormular {...p} />
    case 'auswahl_mehrere':
      return <AuswahlFormular {...p} mehrfach onChange={(b) => setze({ ...b, mehrfach: true })} />
    case 'true_false':
      return <RichtigFalschFormular {...p} />
    case 'fill_blanks':
      return <LueckenFormular {...p} />
    case 'freitext':
      return <FreitextFormular {...p} />
    case 'reihenfolge':
      return <ReihenfolgeFormular {...p} />
    case 'drag_drop':
      return <ZuordnenFormular {...p} />
    case 'calculation_exercise':
      return <RechenFormular {...p} />
    default:
      return (
        <div className="space-y-2">
          <p className="text-sm text-ws-orange">
            Unbekannte Frage („{s(frage.type)}“) – die Seite überspringt sie. Wähle oben einen Aufgabentyp oder entferne die Frage.
          </p>
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-ws-line bg-ws-surface p-3 text-xs text-ws-text">
            {JSON.stringify(frage, null, 2)}
          </pre>
        </div>
      )
  }
}

function VideoFrage({
  frage,
  nr,
  setze,
  wechsle,
}: {
  frage: Block
  nr: number
  setze: (f: Block) => void
  wechsle: (ziel: VideoArt) => void
}) {
  const typId = useId()
  // Tippstand des Zeitfelds (z. B. „1:“ beim Tippen). Er gilt nur, solange er zum gespeicherten Zeitpunkt gehört:
  // Nach Verschieben oder Löschen steht an dieser Stelle eine andere Frage, dann zählt ihr eigener Zeitpunkt (BUG-1).
  const [zeit, setZeit] = useState<{ text: string; fuer: unknown }>({ text: alsZeit(frage.time), fuer: frage.time })
  const zeitText = Object.is(zeit.fuer, frage.time) ? zeit.text : alsZeit(frage.time)
  const art = videoArt(frage)
  return (
    <>
      <div className="grid items-end gap-2 sm:grid-cols-[8rem_1fr]">
        <Feld
          label="Zeitpunkt"
          wert={zeitText}
          onChange={(v) => {
            const sek = ausZeit(v)
            setZeit({ text: v, fuer: sek })
            setze({ ...frage, time: sek })
          }}
          hinweis="mm:ss"
        />
        <div className="space-y-1.5 sm:pb-5">
          <Label htmlFor={typId}>Aufgabentyp von Frage {nr}</Label>
          <Select value={art ?? ''} onValueChange={(v) => wechsle(v as VideoArt)}>
            <SelectTrigger id={typId} className="min-h-11 w-full rounded-xl">
              <SelectValue placeholder={`Unbekannte Frage (${s(frage.type)})`} />
            </SelectTrigger>
            <SelectContent>
              {VIDEO_ARTEN.map((a) => (
                <SelectItem key={a.wert} value={a.wert} className="min-h-11">
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <FrageKoerper frage={frage} setze={setze} />
    </>
  )
}

export function VideoFormular({ block, onChange }: FormProps) {
  const url = s(block.url)
  const fragen = liste(block.questions) as Block[]
  const [katalog, setKatalog] = useState(false)
  // Rückfrage vor einem Typwechsel, bei dem Eingaben verloren gehen
  const [rueckfrage, setRueckfrage] = useState<{ nr: number; ziel: VideoArt; frage: Block; verloren: string[] } | null>(null)
  // Zeitfelder halten ihren Tippstand selbst; nach einem Typwechsel neu aufbauen
  const [stand, setStand] = useState(0)
  const hinweise = videoHinweise(fragen)

  const setzeFragen = (l: Block[], feld = 'questions') => onChange({ ...block, questions: l }, feld)

  function wechsle(i: number, ziel: VideoArt) {
    const alt = fragen[i]
    const { frage, verloren } = wechsleVideoFrage(alt, ziel)
    if (frage === alt) return
    if (verloren.length) {
      setRueckfrage({ nr: i, ziel, frage, verloren })
      return
    }
    setzeFragen(fragen.map((f, j) => (j === i ? frage : f)), 'questions-typ')
    setStand((x) => x + 1)
  }

  return (
    <div className="space-y-4">
      <Feld
        label="Adresse des Videos"
        pflicht
        wert={url}
        onChange={(v) => onChange({ ...block, url: v.trim() }, 'url')}
        hinweis={url && !/^https?:\/\//i.test(url) ? 'Die Adresse sollte mit https:// beginnen.' : 'Das Video öffnet sich in einem neuen Tab, z. B. von YouTube oder der Mediathek.'}
      />
      <Liste
        key={stand}
        titel="Fragen"
        einzahl="Frage"
        mindestens={1}
        eintraege={fragen}
        neu={() => neueVideoFrage('auswahl')}
        hinzufuegen={() => setKatalog(true)}
        onChange={(l) => setzeFragen(l)}
      >
        {(f, i, setze) => <VideoFrage frage={f} nr={i + 1} setze={setze} wechsle={(ziel) => wechsle(i, ziel)} />}
      </Liste>
      {hinweise.length > 0 && (
        <ul className="space-y-1 text-sm text-ws-muted" aria-label="Hinweise zu den Fragen">
          {hinweise.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}
      <KatalogDialog
        offen={katalog}
        onOpenChange={setKatalog}
        erlaubt={VIDEO_KATALOG}
        onWaehle={(typ) => {
          merkeZuletzt(typ)
          setKatalog(false)
          // Neue Frage am Ende, mit Beispielinhalt; Zeitpunkt nach der letzten Frage
          const letzte = fragen.length ? Number(fragen[fragen.length - 1].time) : 0
          const art = (typ === 'multiple_choice' ? 'auswahl' : typ) as VideoArt
          setzeFragen([...fragen, neueVideoFrage(art, Number.isFinite(letzte) ? letzte : 0)], 'questions-neu')
        }}
      />
      <AlertDialog open={rueckfrage !== null} onOpenChange={(o) => !o && setRueckfrage(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Frage {rueckfrage ? rueckfrage.nr + 1 : ''} zu „{rueckfrage ? artName(rueckfrage.ziel) : ''}“ wechseln?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Zeitpunkt und Fragetext bleiben erhalten. Das geht verloren: {rueckfrage?.verloren.join(', ')}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={NEBENAKTION} autoFocus>
              Abbrechen
            </AlertDialogCancel>
            <AlertDialogAction
              className="min-h-11 rounded-xl bg-ws-green text-ws-on-accent hover:bg-ws-green-hover"
              onClick={() => {
                if (!rueckfrage) return
                setzeFragen(fragen.map((f, j) => (j === rueckfrage.nr ? rueckfrage.frage : f)), 'questions-typ')
                setRueckfrage(null)
                setStand((x) => x + 1)
              }}
            >
              Wechseln
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

