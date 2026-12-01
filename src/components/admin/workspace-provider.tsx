'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { HilfeId } from '@/lib/hilfe-seiten'
import { saveWorkspaceTheme, type WorkspaceTheme } from '@/lib/workspace-theme'

/**
 * Gemeinsamer Zustand des Lehrkräfte-Rahmens (PROJ-45): Darstellung
 * (hell/dunkel/System), der letzte Teil der Brotkrumen auf Detailseiten, ob
 * die Schnellsuche offen ist und auf welcher Seite die Hilfe offen ist (PROJ-140).
 */
interface WorkspaceContextValue {
  theme: WorkspaceTheme
  setTheme: (theme: WorkspaceTheme) => void
  /** Letztes Glied der Brotkrumen auf Detailseiten, z. B. der Titel eines Nachweises */
  detailCrumb: string | null
  setDetailCrumb: (label: string | null) => void
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
  /** Wurde die Schnellsuche schon einmal geöffnet? Erst dann wird sie nachgeladen. */
  commandLoaded: boolean
  /** PROJ-140: Adresse, auf der die Hilfe geöffnet wurde; `null` = zu */
  hilfePfad: string | null
  setHilfePfad: (pfad: string | null) => void
  /** PROJ-140: Hilfe, die die Seite selbst nennt (Reiter der Werkzeugkiste); `null` = nach der Adresse */
  hilfeDerSeite: HilfeId | null
  setHilfeDerSeite: (id: HilfeId | null) => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({
  initialTheme,
  children,
}: {
  initialTheme: WorkspaceTheme
  children: React.ReactNode
}) {
  const [theme, setThemeState] = useState(initialTheme)
  const [detailCrumb, setDetailCrumb] = useState<string | null>(null)
  const [commandOpen, setCommandOpenState] = useState(false)
  const [commandLoaded, setCommandLoaded] = useState(false)
  const [hilfePfad, setHilfePfad] = useState<string | null>(null)
  const [hilfeDerSeite, setHilfeDerSeite] = useState<HilfeId | null>(null)

  const setTheme = useCallback((next: WorkspaceTheme) => {
    setThemeState(next)
    saveWorkspaceTheme(next)
  }, [])

  const setCommandOpen = useCallback((open: boolean) => {
    if (open) setCommandLoaded(true)
    setCommandOpenState(open)
  }, [])

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      detailCrumb,
      setDetailCrumb,
      commandOpen,
      setCommandOpen,
      commandLoaded,
      hilfePfad,
      setHilfePfad,
      hilfeDerSeite,
      setHilfeDerSeite,
    }),
    [theme, setTheme, detailCrumb, commandOpen, setCommandOpen, commandLoaded, hilfePfad, hilfeDerSeite],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace() außerhalb von <WorkspaceProvider>')
  return ctx
}

/** Wie useWorkspace, aber ohne Fehler außerhalb des Rahmens (z. B. in Einzeltests von Seiten) */
export function useOptionalWorkspace(): WorkspaceContextValue | null {
  return useContext(WorkspaceContext)
}
