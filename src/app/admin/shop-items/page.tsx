'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Edit, Plus, Store } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  ShopItemFormModal,
  type AdminShopItemRow,
} from '@/components/admin/shop-item-form-modal'
import { useDepartment } from '@/components/department-provider'
import { HofItemIcon } from '@/components/hof-item-icon'
import { HofRarityLabel } from '@/components/hof-rarity-frame'
import { hofCategoryLabel, type HofCategory } from '@/lib/hof-icons'
import type { HofRarity } from '@/lib/hof-rarity'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { BEGRIFFE } from '@/lib/begriffe'
import { AdminErrorState, AdminEmptyState } from '@/components/admin/admin-states'
import { LastChangedLine } from '@/components/admin/content-meta'
import { AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'

type ShopItemListItem = {
  id: string
  name: string
  description: string
  category: HofCategory | ''
  icon_key: string
  icon?: string | null
  price: number
  rarity?: HofRarity
  rarity_override?: HofRarity | null
  is_active: boolean
  purchase_count: number
  last_change?: { by: string | null; at: string; action: string } | null
}

export default function AdminShopItemsPage() {
  const { hofName, hofShortName, code: departmentCode } = useDepartment()
  const [items, setItems] = useState<ShopItemListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [needsDepartment, setNeedsDepartment] = useState(false)
  const [departmentId, setDepartmentId] = useState<string | undefined>(undefined)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AdminShopItemRow | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadFailed(false)
    try {
      const res = await fetch('/api/admin/shop-items')
      if (!res.ok) {
        setLoadFailed(true)
        return
      }
      const json = await res.json()
      setItems(json.items ?? [])
      setDepartmentId(json.departmentId ?? undefined)
      setNeedsDepartment(Boolean(json.needsDepartment))
    } catch (err) {
      console.error(err)
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }, [hofShortName])

  useEffect(() => {
    load()
  }, [load])

  async function toggleActive(item: ShopItemListItem, next: boolean) {
    try {
      const res = await fetch(`/api/admin/shop-items/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: next }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data?.error ?? 'Status konnte nicht geändert werden.')
        return
      }
      toast.success(next ? 'Gegenstand aktiviert' : 'Gegenstand deaktiviert')
      load()
    } catch (err) {
      console.error(err)
      toast.error('Netzwerkfehler')
    }
  }

  // Leere Liste: die Hauptaktion steht dann im Leerzustand, nicht doppelt im Seitenkopf
  const showEmpty = !loadFailed && !loading && !needsDepartment && items.length === 0

  function openEdit(item: ShopItemListItem) {
    setEditing({
      id: item.id,
      name: item.name,
      description: item.description,
      category: item.category,
      icon_key: item.icon_key,
      price: item.price,
      rarity_override: item.rarity_override ?? null,
    })
    setFormOpen(true)
  }

  const columns: AdminListColumn<ShopItemListItem>[] = [
    {
      key: 'item',
      label: 'Gegenstand',
      role: 'title',
      cell: (item) => (
        <div className="flex items-center gap-2">
          <HofItemIcon
            departmentCode={departmentCode}
            iconKey={item.icon_key}
            legacyIcon={item.icon}
            name={item.name}
            svgClassName="w-6 h-6"
            isoClassName="w-12 h-10"
            emojiClassName="text-xl"
          />
          <div className="min-w-0 max-w-md [overflow-wrap:anywhere]">
            <p>{item.name}</p>
            <p className="text-xs text-ws-muted font-normal">
              {item.category ? hofCategoryLabel(item.category, departmentCode) : 'Ohne Kategorie'}
            </p>
            <p className="line-clamp-2 text-xs text-ws-muted font-normal" title={item.description}>
              {item.description}
            </p>
            <LastChangedLine by={item.last_change?.by} at={item.last_change?.at} />
          </div>
        </div>
      ),
    },
    {
      key: 'rarity',
      label: 'Seltenheit',
      role: 'detail',
      cell: (item) => (
        <>
          {item.rarity && item.rarity !== 'standard' ? (
            <HofRarityLabel
              rarity={item.rarity}
              className={item.rarity === 'episch' ? 'text-ws-gold bg-ws-gold/10' : 'text-ws-blue bg-ws-blue/10'}
            />
          ) : (
            <span className="text-ws-faint">Standard</span>
          )}
          {item.rarity_override && (
            <span className="ml-1 text-xs text-ws-faint" title="Manuell gesetzt">
              (manuell)
            </span>
          )}
        </>
      ),
    },
    { key: 'price', label: 'Preis', role: 'detail', cell: (item) => item.price },
    { key: 'purchases', label: 'Käufe', role: 'detail', cell: (item) => item.purchase_count },
    {
      key: 'status',
      label: 'Status',
      role: 'status',
      cell: (item) => (
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm text-ws-text">
          <Switch
            checked={item.is_active}
            onCheckedChange={(v) => toggleActive(item, v)}
            aria-label={`Aktiv: ${item.name}`}
          />
          <span aria-hidden>{item.is_active ? 'Aktiv' : 'Inaktiv'}</span>
        </label>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={BEGRIFFE.shopGegenstaende}
        description={
          loading && items.length === 0 ? 'Wird geladen …' : <>{items.length} {items.length === 1 ? 'Gegenstand' : 'Gegenstände'} im {hofName}-Katalog</>
        }
        actions={
          showEmpty || needsDepartment ? undefined : (
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
              className="bg-ws-green hover:bg-ws-green-hover text-ws-on-accent rounded-xl"
            >
              <Plus className="w-4 h-4 mr-2" />
              Neuer Gegenstand
            </Button>
          )
        }
      />

      {loadFailed ? (
        <AdminErrorState message="Die Gegenstände konnten gerade nicht geladen werden." onRetry={load} />
      ) : needsDepartment ? (
        <AdminEmptyState
          icon={Store}
          title="Bitte wähle einen Bereich"
          description="Shop-Gegenstände gehören zu einem Bereich. Wähle in der Seitenleiste bei „Bereich“ Spedition oder Tourismus."
        />
      ) : showEmpty ? (
        <AdminEmptyState
          icon={Store}
          title={`Noch keine Gegenstände für ${hofShortName}`}
          description="Lege den ersten Gegenstand für den Katalog an."
          action={
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
              className="bg-ws-green hover:bg-ws-green-hover text-ws-on-accent rounded-xl min-h-11"
            >
              <Plus className="w-4 h-4 mr-2" />
              Neuer Gegenstand
            </Button>
          }
        />
      ) : (
        <AdminList
          label={BEGRIFFE.shopGegenstaende}
          columns={columns}
          rows={items}
          rowKey={(item) => item.id}
          rowLabel={(item) => item.name}
          loading={loading}
          actions={(item) => (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Bearbeiten: ${item.name}`}
                    onClick={() => openEdit(item)}
                    className="size-11 rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text"
                  >
                    <Edit className="size-4" aria-hidden />
                  </Button>
                </TooltipTrigger>
                {item.purchase_count > 0 && (
                  <TooltipContent className="bg-ws-bg text-ws-text border-ws-line">
                    Bereits {item.purchase_count}× gekauft — Preisänderung wirkt nur auf künftige Käufe.
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          )}
        />
      )}

      <ShopItemFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        item={editing}
        departmentId={departmentId}
        onSuccess={load}
      />
    </div>
  )
}
