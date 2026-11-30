import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

/** Ankündigung eines Seitenwechsels ohne Link (Schnellsuche) */
const NAVIGATE = 'ws:navigate'

/**
 * Vor `router.push` aufrufen, wenn der Wechsel nicht über einen Link läuft.
 * `false`: Eine Seite mit ungespeicherten Angaben fragt jetzt selbst nach.
 */
export function mayNavigate(href: string): boolean {
  return window.dispatchEvent(new CustomEvent(NAVIGATE, { detail: href, cancelable: true }))
}

/** Platzhalter-Ziel für die Zurück-Taste bzw. Wischgeste */
const BACK = '__back__'

/**
 * Rückfrage vor dem Verlassen einer Seite mit ungespeicherten Angaben
 * (PROJ-133, gemeinsam seit PROJ-135): Schließen/Neuladen fragt der Browser,
 * Seitenwechsel in der App fragt die Seite selbst (`asking` → AlertDialog).
 *
 * `dirty` sollte nach der ersten Eingabe an bleiben, weil für die Zurück-Taste
 * ein Zwischeneintrag im Verlauf liegt.
 */
export function useLeaveGuard(dirty: boolean) {
  const router = useRouter()
  const [pendingHref, setPendingHref] = useState<string | null>(null)
  const released = useRef(false)
  const sentinelPushed = useRef(false)

  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (released.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    const onClick = (e: MouseEvent) => {
      if (released.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return
      const href = a.getAttribute('href') ?? ''
      if (!href.startsWith('/') || href.startsWith('//')) return
      e.preventDefault()
      e.stopPropagation()
      setPendingHref(href)
    }
    // Zurück-Taste und Wischgeste: Ein Zwischeneintrag im Verlauf fängt sie ab und fragt nach
    if (!sentinelPushed.current) {
      sentinelPushed.current = true
      window.history.pushState({ leaveGuard: true }, '', window.location.href)
    }
    const onPopState = () => {
      if (released.current) return
      window.history.pushState({ leaveGuard: true }, '', window.location.href)
      setPendingHref(BACK)
    }
    const onNavigate = (e: Event) => {
      if (released.current) return
      e.preventDefault()
      setPendingHref((e as CustomEvent<string>).detail)
    }
    window.addEventListener(NAVIGATE, onNavigate)
    window.addEventListener('beforeunload', onBeforeUnload)
    window.addEventListener('popstate', onPopState)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener(NAVIGATE, onNavigate)
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('popstate', onPopState)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty])

  const stay = useCallback(() => setPendingHref(null), [])

  const leave = useCallback(() => {
    released.current = true
    const href = pendingHref
    setPendingHref(null)
    if (href === BACK) window.history.go(-2)
    else if (href) router.push(href)
  }, [pendingHref, router])

  /** Nach dem Speichern: nicht mehr fragen und zum Ziel wechseln, ohne den Zwischeneintrag stehen zu lassen */
  const finish = useCallback(
    (href: string) => {
      released.current = true
      if (sentinelPushed.current) router.replace(href)
      else router.push(href)
    },
    [router],
  )

  return { asking: pendingHref !== null, stay, leave, finish }
}
