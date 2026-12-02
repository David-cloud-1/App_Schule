'use client'

import { passtWoerter } from '@/lib/schnellsuche'
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  Ban,
  CheckCircle2,
  ChevronDown,
  Download,
  KeyRound,
  Loader2,
  MapPinned,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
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
import { createClient } from '@/lib/supabase-browser'
import { useAdminRole, useOptionalAdminRole } from '@/components/admin/admin-role-provider'
import { MoveDepartmentDialog } from '@/components/admin/move-department-dialog'
import { roleChangeDescription } from '@/components/admin/role-change-text'
import { ASSIGNABLE_ROLES, ROLE_LABEL, USER_ROLES, type UserRole } from '@/lib/roles'
import { AdminRowActions } from '@/components/admin/admin-row-actions'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminEmptyState, AdminErrorState } from '@/components/admin/admin-states'
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminFilterEmpty, AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'
import { useListFilters } from '@/hooks/use-list-filters'
import { useIsNarrowList } from '@/hooks/use-list-form'
import type { ListFilterDef } from '@/lib/list-filters'
import { saveListQuery } from '@/lib/list-memory'
import { SortableTableHead } from '@/components/admin/sortable-table-head'
import { SetPasswordDialog } from '@/components/admin/set-password-dialog'
import { CreateAccountMenu } from '@/components/admin/create-account-menu'
import { DeleteAccountDialog } from '@/components/admin/delete-account-dialog'
import { SELECT_CHECKBOX_CLASS, UserBulkBar } from '@/components/admin/user-bulk-bar'
import { UserBulkDetailsDialog, UserBulkDialog, type BulkRequest } from '@/components/admin/user-bulk-dialog'
import { resultMessage, summarize, type BulkAction, type BulkResultItem } from '@/lib/user-bulk'
import { buildUsersCsv, usersCsvFilename } from '@/lib/user-csv'
import {
  ACTIVITY_FILTERS,
  ACTIVITY_LABEL,
  DEFAULT_SORT,
  defaultDir,
  matchesActivity,
  parseUserListParams,
  SORT_KEYS,
  SORT_LABEL,
  sortUsers,
  userListParams,
  type ActivityFilter,
  type SortDir,
  type SortKey,
} from '@/lib/user-list'

type Role = UserRole
type RoleFilter = 'all' | Role

type AdminUserRow = {
  id: string
  display_name: string | null
  email: string | null
  role: Role
  department_id: string | null
  total_xp: number
  current_streak: number
  last_session_date: string | null
  /** Letzter Login (aus dem Login-Konto), damit verwaiste Lehrer-Zugänge auffallen (PROJ-44) */
  last_sign_in_at?: string | null
  /** Name des Fachbereichs — nur in der Ansicht „Alle Bereiche“ befüllt */
  department_name?: string | null
  /** Registriert am — nur für den CSV-Export (PROJ-61) */
  created_at?: string | null
  banned: boolean
}

const ROLE_FILTER_LABEL: Record<RoleFilter, string> = {
  all: 'Alle Rollen',
  student: 'Azubis',
  teacher: 'Lehrkräfte',
  department_admin: 'Bereichs-Admins',
  admin: 'Super-Admin',
}

/** Filter der Nutzerliste (PROJ-139): die Rolle ist der Hauptfilter. Am Laptop stehen beide offen. */
const FILTER_DEFS: readonly ListFilterDef[] = [
  {
    key: 'role',
    param: 'rolle',
    label: 'Rolle',
    neutral: 'all',
    options: (['all', ...USER_ROLES] as RoleFilter[]).map((value) => ({ value, label: ROLE_FILTER_LABEL[value] })),
    parse: (v) => ((USER_ROLES as readonly string[]).includes(v) ? v : null),
  },
  {
    key: 'activity',
    param: 'aktiv',
    label: 'Aktivität',
    neutral: 'all',
    options: ACTIVITY_FILTERS.map((value) => ({ value, label: ACTIVITY_LABEL[value] })),
    parse: (v) => ((ACTIVITY_FILTERS as readonly string[]).includes(v) ? v : null),
  },
]

function UsersPageContent() {
  const { isSuperAdmin } = useAdminRole()
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const narrow = useIsNarrowList()
  // Super-Admin: bereichsübergreifend suchen, z. B. um eine Lehrkraft freizuschalten,
  // die sich über eine andere Bereichs-Adresse registriert hat (PROJ-44)
  const [allDepartments, setAllDepartments] = useState(false)
  // Mit Bereichsleiste im Seitenkopf (PROJ-70) entscheidet sie; der Schalter unten ist nur der Ersatz ohne Leiste
  const barScope = useOptionalAdminRole()?.scope
  const showAllDepartments = isSuperAdmin && (barScope ? barScope.current === null : allDepartments)
  const [ownId, setOwnId] = useState<string | null>(null)
  const [target, setTarget] = useState<AdminUserRow | null>(null)
  const [roleChange, setRoleChange] = useState<{ user: AdminUserRow; newRole: Role } | null>(null)
  const [moveTarget, setMoveTarget] = useState<AdminUserRow | null>(null)
  const [passwordTarget, setPasswordTarget] = useState<AdminUserRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // Mehrfachauswahl und Export (PROJ-61, nur Super-Admin): die Auswahl lebt nur in dieser Seite
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulk, setBulk] = useState<BulkRequest | null>(null)
  const [bulkDetails, setBulkDetails] = useState<{ action: BulkAction; results: BulkResultItem[] } | null>(null)
  const [exporting, setExporting] = useState(false)
  // Filter und Sortierung stehen in der Adresse (PROJ-57/139): Neuladen und geteilte Links
  // zeigen dieselbe Ansicht. Der Suchtext steht dort nie.
  const listFilters = useListFilters(FILTER_DEFS)
  const { query: search, paramString, setParams } = listFilters
  const roleFilter = listFilters.values.role as RoleFilter
  const activity = listFilters.values.activity as ActivityFilter
  const view = useMemo(() => parseUserListParams(new URLSearchParams(paramString)), [paramString])

  // Für „Zurück zur Liste“ auf der Detailseite
  useEffect(() => {
    saveListQuery('nutzer', paramString)
  }, [paramString])

  const updateSort = useCallback(
    (sort: SortKey, dir: SortDir) =>
      setParams((current) => userListParams({ sort, dir, activity: parseUserListParams(current).activity }, current)),
    [setParams],
  )

  function handleSort(key: SortKey) {
    // Mit der angezeigten Sortierung vergleichen, nicht mit der gespeicherten (QA BUG-57-1)
    if (effectiveSort.key === key) updateSort(key, effectiveSort.dir === 'asc' ? 'desc' : 'asc')
    else updateSort(key, defaultDir(key))
  }

  // Ohne Spalte „Bereich“ (nur in „Alle Bereiche“) fällt deren Sortierung auf den Standard zurück
  const effectiveSort: { key: SortKey; dir: SortDir } =
    view.sort === 'department' && !showAllDepartments ? DEFAULT_SORT : { key: view.sort, dir: view.dir }

  const load = useCallback(async () => {
    setLoading(true)
    setLoadFailed(false)
    try {
      const res = await fetch(showAllDepartments ? '/api/admin/users?scope=all' : '/api/admin/users')
      if (!res.ok) {
        setLoadFailed(true)
        return
      }
      const json = await res.json()
      setUsers(json.users ?? [])
    } catch (err) {
      console.error(err)
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }, [showAllDepartments])

  useEffect(() => {
    load()
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setOwnId(data.user?.id ?? null)
    })
  }, [load])

  const filtered = useMemo(() => {
    const now = new Date()
    const matching = users.filter(
      (u) =>
        (roleFilter === 'all' || u.role === roleFilter) &&
        matchesActivity(u, activity, now) &&
        // PROJ-141: Wort für Wort, ä = ae – wie die Schnellsuche
        passtWoerter(search, u.display_name, u.email),
    )
    return sortUsers(matching, effectiveSort.key, effectiveSort.dir)
  }, [users, search, roleFilter, activity, effectiveSort.key, effectiveSort.dir])

  const sortableKeys = SORT_KEYS.filter((k) => k !== 'department' || showAllDepartments)

  const selectable = useMemo(
    () => (isSuperAdmin ? filtered.filter((u) => u.id !== ownId) : []),
    [filtered, isSuperAdmin, ownId],
  )
  // Was ein Filter ausblendet oder was nicht mehr da ist, fällt aus der Auswahl (PROJ-139)
  useEffect(() => {
    setSelected((prev) => {
      const visible = new Set(selectable.map((u) => u.id))
      const next = new Set([...prev].filter((id) => visible.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [selectable])

  const selectedVisible = useMemo(() => selectable.filter((u) => selected.has(u.id)), [selectable, selected])
  const allVisibleSelected = selectable.length > 0 && selectedVisible.length === selectable.length
  const someVisibleSelected = selectedVisible.length > 0 && !allVisibleSelected

  function toggleRow(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  function toggleAllVisible(checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const u of selectable) {
        if (checked) next.add(u.id)
        else next.delete(u.id)
      }
      return next
    })
  }

  const nameOf = useCallback(
    (id: string) => {
      const u = users.find((x) => x.id === id)
      return u?.display_name ?? u?.email ?? 'Unbekanntes Konto'
    },
    [users],
  )

  function openBulk(action: BulkAction) {
    // Schon gesperrte bzw. entsperrte Personen müssen nicht noch einmal bearbeitet werden
    const relevant =
      action === 'ban'
        ? selectedVisible.filter((u) => !u.banned)
        : action === 'unban'
          ? selectedVisible.filter((u) => u.banned)
          : selectedVisible
    const left = selectedVisible.length - relevant.length
    setBulk({
      action,
      targets: relevant.map((u) => ({ id: u.id, name: u.display_name ?? u.email ?? 'Konto' })),
      note:
        left > 0
          ? `${left} ${left === 1 ? 'ist' : 'sind'} schon ${action === 'ban' ? 'gesperrt' : 'entsperrt'} und ${left === 1 ? 'wird' : 'werden'} ausgelassen.`
          : undefined,
    })
  }

  function handleBulkFinished(action: BulkAction, results: BulkResultItem[], departmentId?: string) {
    setBulk(null)
    const { skipped, failed } = summarize(results)
    // Erledigte Konten sind abgewählt; übersprungene und fehlgeschlagene bleiben markiert
    setSelected((prev) => {
      const next = new Set(prev)
      for (const r of results) if (r.status === 'done') next.delete(r.id)
      return next
    })
    const message = resultMessage(action, results)
    const failedIds = results.filter((r) => r.status === 'failed').map((r) => r.id)
    if (failed > 0) {
      toast.error(message, {
        duration: 15000,
        action: { label: 'Details', onClick: () => setBulkDetails({ action, results }) },
        cancel: {
          label: 'Erneut versuchen',
          onClick: () =>
            setBulk({
              action,
              departmentId,
              autoStart: true,
              targets: failedIds.map((id) => ({ id, name: nameOf(id) })),
            }),
        },
      })
    } else if (skipped > 0) {
      toast.success(message, { action: { label: 'Details', onClick: () => setBulkDetails({ action, results }) } })
    } else {
      toast.success(message)
    }
    load()
  }

  async function handleExport(selectionOnly: boolean) {
    const rows = selectionOnly ? selectedVisible : filtered
    if (rows.length === 0 || exporting) return
    setExporting(true)
    try {
      // Erst protokollieren, dann herunterladen: kein Export von Personendaten ohne Spur
      const res = await fetch('/api/admin/users/export-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count: rows.length,
          selection_only: selectionOnly,
          scope: showAllDepartments ? 'all' : 'department',
          role: roleFilter,
          activity,
          sort: effectiveSort.key,
          dir: effectiveSort.dir,
          has_search: search.trim() !== '',
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        toast.error(data?.error ?? 'Der Export konnte nicht protokolliert werden.')
        return
      }
      const csv = buildUsersCsv(rows)
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = usersCsvFilename(showAllDepartments ? null : rows[0]?.department_name)
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast.success(`${rows.length} ${rows.length === 1 ? 'Zeile' : 'Zeilen'} exportiert`)
    } catch (err) {
      console.error(err)
      toast.error('Netzwerkfehler')
    } finally {
      setExporting(false)
    }
  }

  async function handleConfirm() {
    if (!target) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ banned: !target.banned }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data?.error ?? 'Aktion fehlgeschlagen')
        return
      }
      toast.success(target.banned ? 'Nutzer entsperrt' : 'Nutzer gesperrt')
      setTarget(null)
      load()
    } catch (err) {
      console.error(err)
      toast.error('Netzwerkfehler')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRoleConfirm() {
    if (!roleChange) return
    setSubmitting(true)
    try {
      const payload: { role: Role } = { role: roleChange.newRole }
      const res = await fetch(`/api/admin/users/${roleChange.user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data?.error ?? 'Aktion fehlgeschlagen')
        return
      }
      toast.success(`Rolle geändert zu „${ROLE_LABEL[roleChange.newRole]}“`)
      setRoleChange(null)
      load()
    } catch (err) {
      console.error(err)
      toast.error('Netzwerkfehler')
    } finally {
      setSubmitting(false)
    }
  }

  // Bereichs-Admins dürfen nur Azubis sperren/verschieben, der Super-Admin jedes Konto
  // außer Super-Admins (Schnittstelle: PATCH /api/admin/users/[id])
  function rowItems(u: AdminUserRow) {
    const isSelf = ownId === u.id
    const canModerate = isSuperAdmin || u.role === 'student'
    const canMove =
      !isSelf && (u.role === 'student' || (isSuperAdmin && (u.role === 'teacher' || u.role === 'department_admin')))
    return [
      // Rollen vergeben — nur Super-Admin (AC-7)
      ...(isSuperAdmin && !isSelf
        ? ASSIGNABLE_ROLES.filter((r) => r !== u.role).map((r) => ({
            key: `role-${r}`,
            label: `Rolle ändern: ${ROLE_LABEL[r]}`,
            icon: <ShieldCheck className="size-4" />,
            onSelect: () => setRoleChange({ user: u, newRole: r }),
          }))
        : []),
      // Bereich verschieben — Azubis: beide Admin-Rollen; Lehrer-Konten: nur Super-Admin
      {
        key: 'move',
        label: 'In anderen Bereich verschieben',
        icon: <MapPinned className="size-4" />,
        onSelect: () => setMoveTarget(u),
        hidden: !canMove,
      },
      // Passwort neu vergeben (PROJ-58) — gleiche Regel wie beim Sperren
      {
        key: 'password',
        label: 'Passwort neu vergeben',
        icon: <KeyRound className="size-4" />,
        onSelect: () => setPasswordTarget(u),
        hidden: isSelf || !canModerate,
      },
      {
        key: 'ban',
        label: u.banned ? 'Entsperren' : 'Sperren',
        icon: u.banned ? <CheckCircle2 className="size-4" /> : <Ban className="size-4" />,
        onSelect: () => setTarget(u),
        hidden: isSelf || !canModerate,
      },
      // Konto löschen (PROJ-60) — nur Super-Admin, nie das eigene oder ein Super-Admin-Konto
      {
        key: 'delete',
        label: 'Konto löschen',
        icon: <Trash2 className="size-4" />,
        onSelect: () => setDeleteTarget(u),
        destructive: true,
        hidden: !(isSuperAdmin && !isSelf && u.role !== 'admin'),
      },
    ]
  }
  // Ohne ein einziges Recht entfällt die Aktionsspalte ganz
  const hasActions = filtered.some((u) => rowItems(u).some((i) => !('hidden' in i && i.hidden)))

  const columns = userColumns({
    isSuperAdmin,
    showAllDepartments,
    sort: effectiveSort,
    onSort: handleSort,
  })

  const sortSelect = (
    <Select
      value={`${effectiveSort.key}:${effectiveSort.dir}`}
      onValueChange={(v) => {
        const [sort, dir] = v.split(':') as [SortKey, SortDir]
        updateSort(sort, dir)
      }}
    >
      <SelectTrigger
        aria-label="Sortieren nach"
        className="h-11 w-full rounded-xl border-ws-line bg-ws-surface text-ws-text focus:ring-ws-green"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72 border-ws-line bg-ws-surface text-ws-text">
        {sortableKeys.flatMap((k) =>
          (['asc', 'desc'] as const).map((d) => (
            <SelectItem key={`${k}:${d}`} value={`${k}:${d}`} className="min-h-11 focus:bg-ws-raised focus:text-ws-text">
              {SORT_LABEL[k]} {sortDirLabel(k, d)}
            </SelectItem>
          )),
        )}
      </SelectContent>
    </Select>
  )

  return (
    <div className={selectedVisible.length > 0 ? 'space-y-6 pb-28 sm:pb-0' : 'space-y-6'}>
      <AdminPageHeader
        title="Nutzer"
        description={loading && users.length === 0 ? 'Wird geladen …' : `${filtered.length} von ${users.length}`}
        actions={
          isSuperAdmin ? (
            <>
              <CreateAccountMenu onCreated={load} />
              {selectedVisible.length > 0 ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      disabled={exporting}
                      className="min-h-11 border-ws-line bg-ws-surface text-ws-text hover:bg-ws-raised"
                    >
                      <Download className="size-5" />
                      Exportieren
                      <ChevronDown className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="bg-ws-surface border-ws-line text-ws-text">
                    <DropdownMenuItem onClick={() => handleExport(true)} className="focus:bg-ws-bg focus:text-ws-text">
                      Nur Auswahl ({selectedVisible.length})
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleExport(false)} className="focus:bg-ws-bg focus:text-ws-text">
                      Alle sichtbaren ({filtered.length})
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button
                  variant="outline"
                  disabled={exporting || loading || filtered.length === 0}
                  onClick={() => handleExport(false)}
                  className="min-h-11 border-ws-line bg-ws-surface text-ws-text hover:bg-ws-raised"
                >
                  {exporting ? <Loader2 className="size-5 animate-spin" /> : <Download className="size-5" />}
                  Exportieren
                </Button>
              )}
            </>
          ) : undefined
        }
      />

      {!loadFailed && users.length > 0 && (
        <AdminFilterBar
          defs={FILTER_DEFS}
          filters={listFilters}
          search={{ placeholder: 'Name oder E-Mail', label: 'Name oder E-Mail suchen' }}
          resultCount={loading ? undefined : filtered.length}
          resultNoun={['Konto', 'Konten']}
          // Am Laptop sortieren die Spaltenüberschriften, am Handy steht die Wahl in der Schublade
          sort={narrow ? sortSelect : undefined}
        />
      )}

      {isSuperAdmin && !barScope && (
        <div className="flex min-h-11 w-fit items-center gap-2 rounded-xl border border-ws-line bg-ws-surface px-3">
          <Switch
            id="users-all-departments"
            checked={allDepartments}
            onCheckedChange={setAllDepartments}
            className="data-[state=checked]:bg-ws-green"
          />
          <Label htmlFor="users-all-departments" className="cursor-pointer whitespace-nowrap text-sm text-ws-text">
            Alle Bereiche
          </Label>
        </div>
      )}

      {loadFailed ? (
        <AdminErrorState message="Die Nutzer konnten gerade nicht geladen werden." onRetry={load} />
      ) : !loading && users.length === 0 ? (
        <AdminEmptyState icon={Users} title="Keine Nutzer gefunden." />
      ) : !loading && filtered.length === 0 ? (
        <AdminFilterEmpty onReset={listFilters.reset} />
      ) : (
        <AdminList
          label="Nutzer"
          columns={columns}
          rows={filtered}
          rowKey={(u) => u.id}
          rowLabel={(u) => u.display_name ?? u.email ?? 'Konto'}
          loading={loading}
          loadingRows={6}
          isSelected={(u) => selected.has(u.id)}
          leading={
            isSuperAdmin
              ? {
                  head: (
                    <label className={`flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ws-text ${narrow ? 'w-fit pr-2' : 'w-11 justify-center'}`}>
                      <Checkbox
                        aria-label="Alle sichtbaren Nutzer auswählen"
                        checked={allVisibleSelected ? true : someVisibleSelected ? 'indeterminate' : false}
                        disabled={loading || selectable.length === 0}
                        onCheckedChange={(v) => toggleAllVisible(v === true)}
                        className={SELECT_CHECKBOX_CLASS}
                      />
                      {narrow && 'Alle auswählen'}
                    </label>
                  ),
                  cell: (u) => (
                    <label className="flex size-11 cursor-pointer items-center justify-center">
                      <Checkbox
                        aria-label={`${u.display_name ?? u.email ?? 'Konto'} auswählen`}
                        checked={selected.has(u.id)}
                        disabled={ownId === u.id}
                        onCheckedChange={(v) => toggleRow(u.id, v === true)}
                        className={SELECT_CHECKBOX_CLASS}
                      />
                    </label>
                  ),
                }
              : undefined
          }
          actions={
            hasActions
              ? // Alle Zeilenaktionen in einem ⋯-Menü (PROJ-83)
                (u) => <AdminRowActions subject={u.display_name ?? u.email ?? 'Konto'} items={rowItems(u)} />
              : undefined
          }
        />
      )}

      {isSuperAdmin && (
        <UserBulkBar
          count={selectedVisible.length}
          busy={bulk !== null || exporting}
          onBan={() => openBulk('ban')}
          onUnban={() => openBulk('unban')}
          onMove={() => openBulk('move')}
          onExport={() => handleExport(true)}
          onClear={() => setSelected(new Set())}
        />
      )}

      <UserBulkDialog request={bulk} onCancel={() => setBulk(null)} onFinished={handleBulkFinished} />
      <UserBulkDetailsDialog details={bulkDetails} nameOf={nameOf} onClose={() => setBulkDetails(null)} />

      <AlertDialog
        open={roleChange !== null}
        onOpenChange={(v) => {
          if (!v) setRoleChange(null)
        }}
      >
        <AlertDialogContent className="bg-ws-surface border-ws-line text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>Rolle ändern?</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">
              {roleChange && roleChangeDescription(roleChange.user, roleChange.newRole)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleRoleConfirm()
              }}
              disabled={submitting}
              className="bg-ws-green hover:bg-ws-green-hover text-ws-on-accent"
            >
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Ändern
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={target !== null}
        onOpenChange={(v) => {
          if (!v) setTarget(null)
        }}
      >
        <AlertDialogContent className="bg-ws-surface border-ws-line text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>{target?.banned ? 'Nutzer entsperren?' : 'Nutzer sperren?'}</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">
              {target?.banned
                ? `Der Nutzer ${target?.display_name ?? target?.email} kann sich danach wieder einloggen.`
                : `Der Nutzer ${target?.display_name ?? target?.email} wird daran gehindert, sich einzuloggen.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleConfirm()
              }}
              disabled={submitting}
              className={
                target?.banned
                  ? 'bg-ws-green hover:bg-ws-green-hover text-ws-on-accent'
                  : 'bg-ws-red hover:bg-ws-red-hover text-ws-on-accent'
              }
            >
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {target?.banned ? 'Entsperren' : 'Sperren'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <MoveDepartmentDialog
        open={moveTarget !== null}
        onOpenChange={(v) => {
          if (!v) setMoveTarget(null)
        }}
        userId={moveTarget?.id ?? null}
        userLabel={moveTarget?.display_name ?? moveTarget?.email ?? 'Das Konto'}
        isManager={moveTarget?.role === 'department_admin'}
        currentDepartmentId={moveTarget?.department_id ?? null}
        onSuccess={load}
      />

      <SetPasswordDialog
        open={passwordTarget !== null}
        onOpenChange={(v) => {
          if (!v) setPasswordTarget(null)
        }}
        user={passwordTarget}
      />

      <DeleteAccountDialog
        open={deleteTarget !== null}
        onOpenChange={(v) => {
          if (!v) setDeleteTarget(null)
        }}
        user={deleteTarget}
        onDeleted={() => {
          setDeleteTarget(null)
          load()
        }}
      />
    </div>
  )
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={null}>
      <UsersPageContent />
    </Suspense>
  )
}

/** Spalten der Liste (PROJ-139); am Handy werden daraus Karten */
function userColumns({
  isSuperAdmin,
  showAllDepartments,
  sort,
  onSort,
}: {
  isSuperAdmin: boolean
  showAllDepartments: boolean
  sort: { key: SortKey; dir: SortDir }
  onSort: (key: SortKey) => void
}): AdminListColumn<AdminUserRow>[] {
  const head = (keys: SortKey[], stacked = false) => (
    <SortableTableHead
      sorts={keys.map((key) => ({ key, label: SORT_LABEL[key] }))}
      activeKey={sort.key}
      dir={sort.dir}
      onSort={onSort}
      stacked={stacked}
    />
  )
  return [
    {
      key: 'name',
      label: 'Name',
      role: 'title',
      head: head(['name', 'email']),
      cell: (u) => (
        <>
          {/* Detailseite nur für den Super-Admin (PROJ-59) */}
          {isSuperAdmin ? (
            <Link
              href={`/admin/users/${u.id}`}
              title={`Details zu ${u.display_name ?? u.email ?? 'diesem Konto'}`}
              className="-my-2.5 block w-fit max-w-[16rem] rounded py-2.5 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
            >
              <span className="line-clamp-2 break-words">{u.display_name ?? '—'}</span>
            </Link>
          ) : (
            <span className="line-clamp-2 max-w-[16rem] break-words" title={u.display_name ?? undefined}>
              {u.display_name ?? '—'}
            </span>
          )}
          {u.role !== 'student' && <span className="block text-sm font-normal text-ws-text">{ROLE_LABEL[u.role]}</span>}
          <span className="line-clamp-1 max-w-[16rem] break-all text-sm font-normal text-ws-muted" title={u.email ?? undefined}>
            {u.email ?? '—'}
          </span>
        </>
      ),
    },
    ...(showAllDepartments
      ? [
          {
            key: 'department',
            label: 'Bereich',
            role: 'detail' as const,
            head: head(['department']),
            cell: (u: AdminUserRow) => u.department_name ?? '—',
          },
        ]
      : []),
    {
      key: 'activity',
      label: 'Zuletzt gelernt',
      role: 'detail',
      head: head(['session', 'login'], true),
      className: 'whitespace-nowrap',
      cell: (u) => (
        <>
          {formatDate(u.last_session_date)}
          <span className="block text-ws-muted">Login {formatDate(u.last_sign_in_at ?? null)}</span>
        </>
      ),
    },
    {
      key: 'points',
      label: 'XP · Streak',
      role: 'detail',
      head: head(['xp', 'streak'], true),
      className: 'whitespace-nowrap',
      cell: (u) => (
        <>
          {u.total_xp} XP
          <span className="block text-ws-muted">Streak {u.current_streak}</span>
        </>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      role: 'status',
      head: head(['status']),
      cell: (u) =>
        u.banned ? (
          <Badge className="bg-ws-orange/15 text-ws-orange border-ws-orange/30 hover:bg-ws-orange/15">Gesperrt</Badge>
        ) : (
          <span className="text-sm text-ws-text">Aktiv</span>
        ),
    },
  ]
}

function sortDirLabel(key: SortKey, dir: SortDir): string {
  if (key === 'name' || key === 'email' || key === 'department') return dir === 'asc' ? '(A–Z)' : '(Z–A)'
  if (key === 'status') return dir === 'asc' ? '(aktiv zuerst)' : '(gesperrt zuerst)'
  if (key === 'session' || key === 'login') return dir === 'desc' ? '(neueste zuerst)' : '(älteste zuerst)'
  return dir === 'desc' ? '(höchste zuerst)' : '(niedrigste zuerst)'
}

function formatDate(value: string | null): string {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch {
    return '—'
  }
}
