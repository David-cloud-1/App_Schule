'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { findeWerkzeug, ablaufHref, feldStandards, pruefeTranskript, pruefeVideoLink, WERKZEUGKISTE_HREF, type AblaufEinstellungen, type Werkzeug } from '@/lib/werkzeugkiste'
import { pruefeFall } from '@/lib/werkzeugkiste-belege'
import { ladeHoch, legeAblaufAn, legeFallAblaufAn, legeVideoAblaufAn, lieseSkriptEin, loescheAblauf, WerkzeugFehler } from '@/lib/werkzeugkiste-api'
import { AblaufRahmen, HAUPTAKTION, NEBENAKTION, SchliessenKnopf } from '@/components/werkzeugkiste/ablauf-rahmen'
import { DateiAblage, Hinweis, HochladeFortschritt } from '@/components/werkzeugkiste/schritt-skript'
import { VideoEingabe } from '@/components/werkzeugkiste/schritt-video'
import { FallEingabe, belegeVorwahlFuer } from '@/components/werkzeugkiste/schritt-fall'
import { useHilfe } from '@/components/werkzeugkiste/ablauf-assistent'
import { erkenneProblem } from '@/lib/werkzeugkiste-hilfe'

type Phase = 'wahl' | 'hochladen' | 'lesen' | 'lesefehler'

const ABBRECHEN = {
  titel: 'Abbrechen?',
  text: 'Dein hochgeladenes Skript und alle Eingaben gehen verloren.',
}

/**
 * Schritt 1 eines neuen Ablaufs (PROJ-51). Der Ablauf entsteht erst mit der
 * Datei: anlegen → direkt in den Speicher hochladen → einlesen lassen →
 * weiter zur Adresse des Ablaufs, wo die Kennzahlen stehen.
 */
export function AblaufNeu({ werkzeugParam }: { werkzeugParam: string | null }) {
  const router = useRouter()
  const gewaehlt = findeWerkzeug(werkzeugParam)
  const werkzeug = gewaehlt?.aktiv ? gewaehlt : null

  // PROJ-142: ohne fertiges Werkzeug (alter Link, Lesezeichen) zurück zur Auswahl, keine stille Vorgabe
  useEffect(() => {
    if (!werkzeug) router.replace(WERKZEUGKISTE_HREF)
  }, [werkzeug, router])

  if (!werkzeug) return null
  if (werkzeug.eingabe === 'video') return <VideoNeu werkzeug={werkzeug} />
  if (werkzeug.eingabe === 'fall') return <FallNeu werkzeug={werkzeug} />
  return <SkriptNeu werkzeug={werkzeug} />
}

function AnderesWerkzeug() {
  return (
    <Link
      href={WERKZEUGKISTE_HREF}
      className="inline-flex min-h-11 items-center rounded-xl text-sm font-semibold text-ws-blue hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
    >
      Anderes Werkzeug wählen
    </Link>
  )
}

/**
 * Schritt 1 bei Video-Fragen (PROJ-54, Paket D): kein Hochladen, sondern Link
 * und Transkript einfügen. Der Ablauf entsteht mit einem Aufruf und ist danach
 * schon eingelesen.
 */
function VideoNeu({ werkzeug }: { werkzeug: Werkzeug }) {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [transkript, setTranskript] = useState('')
  const [sendet, setSendet] = useState(false)
  const [fehler, setFehler] = useState<{ text: string; hinweis?: string } | null>(null)

  const bereit = !pruefeTranskript(transkript) && !pruefeVideoLink(url)

  async function weiter() {
    setSendet(true)
    setFehler(null)
    try {
      const { ablauf } = await legeVideoAblaufAn(werkzeug.id, { url: url.trim(), transkript: transkript.trim() })
      router.replace(ablaufHref(ablauf.id, 1))
    } catch (e) {
      setFehler(
        e instanceof WerkzeugFehler
          ? { text: e.message, hinweis: e.hinweis }
          : { text: 'Das hat gerade nicht geklappt. Bitte versuche es erneut.' },
      )
      setSendet(false)
    }
  }

  return (
    <AblaufRahmen
      schritt={1}
      erreicht={1}
      kurzinfo={werkzeug.name}
      titel="Video"
      beschreibung="Die KI sieht das Video nicht, sondern liest sein Transkript. Füge es hier ein."
      schliessen={<SchliessenKnopf />}
      fuss={
        <>
          <span />
          <Button onClick={() => void weiter()} disabled={!bereit || sendet} className={HAUPTAKTION}>
            {sendet && <Loader2 className="mr-2 size-5 animate-spin" aria-hidden />}
            Weiter
          </Button>
        </>
      }
    >
      {!sendet && <AnderesWerkzeug />}
      <VideoEingabe url={url} setUrl={setUrl} transkript={transkript} setTranskript={setTranskript} deaktiviert={sendet} />
      {fehler && (
        <div role="alert">
          <Hinweis ton="warnung">
            <span className="font-semibold">{fehler.text}</span>
            {fehler.hinweis && <span className="mt-1 block text-ws-muted">{fehler.hinweis}</span>}
          </Hinweis>
        </div>
      )}
    </AblaufRahmen>
  )
}

/**
 * Schritt 1 bei der Belege-Werkstatt (PROJ-164): kein Hochladen, sondern den Fall beschreiben und
 * Belege wählen. Der Ablauf entsteht mit einem Aufruf, die Einstellungen kommen gleich mit.
 */
function FallNeu({ werkzeug }: { werkzeug: Werkzeug }) {
  const router = useRouter()
  const [fall, setFall] = useState('')
  const [einstellungen, setEinstellungen] = useState<AblaufEinstellungen>(() => {
    const e = { format: werkzeug.formate[0]?.id ?? '', niveau: '', bildungsgang: '', lernfeld: '', umfang: '', ...feldStandards(werkzeug.id) } as AblaufEinstellungen
    return { ...e, belege: belegeVorwahlFuer(e, '') }
  })
  const [sendet, setSendet] = useState(false)
  const [fehler, setFehler] = useState<{ text: string; hinweis?: string } | null>(null)

  const bereit = !pruefeFall(fall)

  async function weiter() {
    setSendet(true)
    setFehler(null)
    try {
      const teil: Record<string, string> = {}
      for (const f of werkzeug.felder) if (einstellungen[f.id] !== undefined) teil[f.id] = einstellungen[f.id]
      const { ablauf } = await legeFallAblaufAn(werkzeug.id, fall.trim(), teil)
      router.replace(ablaufHref(ablauf.id, 2))
    } catch (e) {
      setFehler(
        e instanceof WerkzeugFehler
          ? { text: e.message, hinweis: e.hinweis }
          : { text: 'Das hat gerade nicht geklappt. Bitte versuche es erneut.' },
      )
      setSendet(false)
    }
  }

  return (
    <AblaufRahmen
      schritt={1}
      erreicht={1}
      kurzinfo={werkzeug.name}
      titel="Fall beschreiben"
      beschreibung="Ein, zwei Sätze genügen. Die App macht daraus Belege, Arbeitsaufträge und Lösungen."
      schliessen={<SchliessenKnopf />}
      fuss={
        <>
          <span />
          <Button onClick={() => void weiter()} disabled={!bereit || sendet} className={HAUPTAKTION}>
            {sendet && <Loader2 className="mr-2 size-5 animate-spin" aria-hidden />}
            Weiter
          </Button>
        </>
      }
    >
      {!sendet && <AnderesWerkzeug />}
      <FallEingabe werkzeug={werkzeug} fall={fall} setFall={setFall} einstellungen={einstellungen} setEinstellungen={setEinstellungen} deaktiviert={sendet} />
      {fehler && (
        <div role="alert">
          <Hinweis ton="warnung">
            <span className="font-semibold">{fehler.text}</span>
            {fehler.hinweis && <span className="mt-1 block text-ws-muted">{fehler.hinweis}</span>}
          </Hinweis>
        </div>
      )}
    </AblaufRahmen>
  )
}

function SkriptNeu({ werkzeug }: { werkzeug: Werkzeug }) {
  const router = useRouter()

  const [phase, setPhase] = useState<Phase>('wahl')
  const [datei, setDatei] = useState<File | null>(null)
  const [prozent, setProzent] = useState(0)
  const [fehler, setFehler] = useState<{ text: string; hinweis?: string } | null>(null)
  const [ablaufId, setAblaufId] = useState<string | null>(null)
  // Assistent „Schritt für Schritt“ (PROJ-87)
  const hilfe = useHilfe(werkzeug.id, 'schreiben')
  const [dateiFehler, setDateiFehler] = useState<string | null>(null)

  function zeigeFehler(e: unknown) {
    if (e instanceof WerkzeugFehler) setFehler({ text: e.message, hinweis: e.hinweis })
    else setFehler({ text: 'Das hat gerade nicht geklappt. Bitte versuche es erneut.' })
  }

  async function einlesen(id: string) {
    setPhase('lesen')
    setFehler(null)
    try {
      await lieseSkriptEin(id)
      router.replace(ablaufHref(id, 1))
    } catch (e) {
      zeigeFehler(e)
      setPhase('lesefehler')
    }
  }

  async function starte(neu: File) {
    setDatei(neu)
    setFehler(null)
    setProzent(0)
    setPhase('hochladen')
    let id: string | null = null
    try {
      const { ablauf, upload } = await legeAblaufAn(werkzeug.id, { name: neu.name, groesse: neu.size, typ: neu.type })
      id = ablauf.id
      setAblaufId(id)
      await ladeHoch(upload, neu, setProzent)
    } catch (e) {
      // Ohne vollständige Datei ist der Ablauf wertlos — gleich wieder entfernen
      if (id) void loescheAblauf(id).catch(() => {})
      setAblaufId(null)
      zeigeFehler(e)
      setPhase('wahl')
      return
    }
    await einlesen(id)
  }

  async function andereDatei() {
    if (ablaufId) await loescheAblauf(ablaufId).catch(() => {})
    setAblaufId(null)
    setDatei(null)
    setFehler(null)
    setPhase('wahl')
  }

  return (
    <AblaufRahmen
      hilfe={{
        steuerung: hilfe,
        kontext: {
          werkzeug: werkzeug.id,
          variante: 'skript',
          folge: ['skript', 'einstellungen', 'auftrag', 'antwort', 'fertig'],
          erledigt: false,
          problem: erkenneProblem({ dateiFehler, lesefehler: phase === 'lesefehler', aktionsFehler: fehler?.text }),
        },
      }}
      schritt={1}
      erreicht={1}
      kurzinfo={datei ? `${datei.name} · ${werkzeug.name}` : werkzeug.name}
      titel="Skript hochladen"
      beschreibung="Word, PDF oder PowerPoint. Rot markierter oder versteckter Text wird als Lösung erkannt."
      schliessen={
        ablaufId ? <SchliessenKnopf rueckfrage={ABBRECHEN} beimAbbrechen={() => loescheAblauf(ablaufId).then(() => {})} /> : <SchliessenKnopf />
      }
      fuss={
        <>
          <span />
          <Button disabled className={HAUPTAKTION}>
            Weiter
          </Button>
        </>
      }
    >
      {phase === 'wahl' && <AnderesWerkzeug />}
      {phase === 'wahl' && <DateiAblage onDatei={starte} beiFehler={setDateiFehler} />}
      {phase === 'wahl' && (
        <p className="text-sm text-ws-faint">Bitte keine Schülerdaten im Skript – nur Unterrichtsmaterial.</p>
      )}
      {(phase === 'hochladen' || phase === 'lesen') && datei && (
        <HochladeFortschritt datei={datei} phase={phase} prozent={prozent} />
      )}
      {fehler && (
        <div role="alert" className="space-y-3">
          <Hinweis ton="warnung">
            <span className="font-semibold">{fehler.text}</span>
            {fehler.hinweis && <span className="mt-1 block text-ws-muted">{fehler.hinweis}</span>}
          </Hinweis>
          {phase === 'lesefehler' && ablaufId && (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button variant="outline" onClick={() => einlesen(ablaufId)} className={NEBENAKTION}>
                <RotateCw className="mr-2 size-4" aria-hidden />
                Erneut versuchen
              </Button>
              <Button variant="outline" onClick={andereDatei} className={NEBENAKTION}>
                Andere Datei wählen
              </Button>
            </div>
          )}
        </div>
      )}
    </AblaufRahmen>
  )
}
