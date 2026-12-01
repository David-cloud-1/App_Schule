'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Edit, Plus, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DepartmentFormModal,
  type AdminDepartmentRow,
} from '@/components/admin/department-form-modal'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { BEGRIFFE } from '@/lib/begriffe'
import { AdminErrorState, AdminEmptyState } from '@/components/admin/admin-states'
import { AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'

const COLUMNS: AdminListColumn<AdminDepartmentRow>[] = [
  {
    key: 'name',
    label: 'Name',
    role: 'title',
    cell: (d) => (
      <>
        {d.name}
        <span className="block text-xs font-normal text-ws-muted">{d.appName}</span>
      </>
    ),
  },
  {
    key: 'code',
    label: 'Kürzel',
    role: 'detail',
    cell: (d) => (
      <Badge variant="outline" className="border-ws-line text-ws-text font-mono">
        {d.code}
      </Badge>
    ),
  },
  {
    key: 'domain',
    label: 'Adresse',
    role: 'detail',
    cell: (d) => <span className="break-all font-mono text-xs">{d.domain ?? '—'}</span>,
  },
]

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState<AdminDepartmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AdminDepartmentRow | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadFailed(false)
    try {
      const res = await fetch('/api/admin/departments')
      if (!res.ok) {
        setLoadFailed(true)
        return
      }
      const json = await res.json()
      setDepartments(json.departments ?? [])
    } catch (err) {
      console.error(err)
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Leere Liste: die Hauptaktion steht dann im Leerzustand, nicht doppelt im Seitenkopf
  const showEmpty = !loadFailed && !loading && departments.length === 0

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={BEGRIFFE.bereiche}
        description={
          loading && departments.length === 0 ? 'Wird geladen …' : <>{departments.length} {departments.length === 1 ? 'Bereich' : 'Bereiche'}</>
        }
        actions={
          showEmpty ? undefined : (
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
              className="bg-ws-green hover:bg-ws-green-hover text-ws-on-accent rounded-xl"
            >
              <Plus className="w-4 h-4 mr-2" />
              Neuer Bereich
            </Button>
          )
        }
      />

      {loadFailed ? (
        <AdminErrorState message="Die Bereiche konnten gerade nicht geladen werden." onRetry={load} />
      ) : showEmpty ? (
        <AdminEmptyState
          icon={Building2}
          title="Noch keine Bereiche"
          description="Lege den ersten Bereich an."
          action={
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
              className="bg-ws-green hover:bg-ws-green-hover text-ws-on-accent rounded-xl min-h-11"
            >
              <Plus className="w-4 h-4 mr-2" />
              Neuer Bereich
            </Button>
          }
        />
      ) : (
        <AdminList
          label={BEGRIFFE.bereiche}
          columns={COLUMNS}
          rows={departments}
          rowKey={(d) => d.id}
          rowLabel={(d) => d.name}
          loading={loading}
          loadingRows={2}
          actions={(d) => (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Bearbeiten: ${d.name}`}
              onClick={() => {
                setEditing(d)
                setFormOpen(true)
              }}
              className="size-11 rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text"
            >
              <Edit className="size-4" aria-hidden />
            </Button>
          )}
        />
      )}

      <DepartmentFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        department={editing}
        onSuccess={load}
      />
    </div>
  )
}
