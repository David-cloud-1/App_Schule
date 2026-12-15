import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getDepartmentForUser } from '@/lib/departments'
import {
  FREEZE_DEFAULT_PRICE,
  FREEZE_MAX,
  availableFreezes,
  berlinDay,
  streakStatus,
  type FreezeBlockReason,
  type FreezePurchaseResponse,
  type FreezeStatusResponse,
} from '@/lib/streak-rules'

/**
 * PROJ-158: Freeze-Vorrat ansehen (GET) und kaufen (POST).
 *
 * Der Browser schickt nichts außer dem Kauf-Wunsch: Preis, Vorrat, Münzen und
 * Gratis-Woche bestimmt die Datenbank (buy_streak_freeze, atomar).
 */

type ProfileRow = {
  streak_freezes: number | null
  freeze_credit_week: string | null
  coin_balance: number | null
  current_streak: number | null
  last_session_date: string | null
}

function blockedReason(freezes: number, coins: number, price: number): FreezeBlockReason {
  if (freezes >= FREEZE_MAX) return 'full'
  if (coins < price) return 'too_poor'
  return null
}

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('profiles')
    .select('streak_freezes, freeze_credit_week, coin_balance, current_streak, last_session_date')
    .eq('id', user.id)
    .maybeSingle()
  if (error || !data) {
    console.error('[GET /api/streak/freeze] profile:', error)
    return NextResponse.json({ error: 'Vorrat konnte nicht geladen werden' }, { status: 500 })
  }
  const p = data as ProfileRow

  const department = await getDepartmentForUser(supabase, user.id)
  let price = FREEZE_DEFAULT_PRICE
  if (department) {
    const { data: dept } = await supabase.from('departments').select('freeze_price').eq('id', department.id).maybeSingle()
    const value = (dept as { freeze_price: number | null } | null)?.freeze_price
    if (typeof value === 'number' && value > 0) price = value
  }

  const today = berlinDay()
  const freezes = availableFreezes(p.streak_freezes, p.freeze_credit_week, today)
  const coins = p.coin_balance ?? 0
  const status = streakStatus(p.current_streak, p.last_session_date, freezes, today)
  const reason = blockedReason(freezes, coins, price)

  const body: FreezeStatusResponse = {
    freezes,
    max: FREEZE_MAX,
    price,
    coin_balance: coins,
    currency_name: department?.currencyName ?? 'Münzen',
    can_buy: reason === null,
    blocked_reason: reason,
    streak: status.streak,
    freezes_needed: status.freezesNeeded,
  }
  return NextResponse.json(body)
}

type BuyResult = {
  ok: boolean
  error?: 'freeze_stock_full' | 'insufficient_funds'
  freezes: number
  coin_balance: number
  price: number
}

export async function POST() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase.rpc('buy_streak_freeze')
  if (error || !data) {
    if (error?.message === 'not_authenticated') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    console.error('[POST /api/streak/freeze]', error)
    return NextResponse.json({ error: 'Kauf fehlgeschlagen' }, { status: 500 })
  }

  const result = data as BuyResult
  if (!result.ok) {
    if (result.error === 'freeze_stock_full') {
      return NextResponse.json(
        { error: `Du hast schon ${FREEZE_MAX} Freezes – mehr passen nicht in den Vorrat.`, freezes: result.freezes },
        { status: 409 },
      )
    }
    const department = await getDepartmentForUser(supabase, user.id)
    return NextResponse.json(
      { error: `Nicht genug ${department?.currencyName ?? 'Münzen'}`, freezes: result.freezes },
      { status: 409 },
    )
  }

  const body: FreezePurchaseResponse = { freezes: result.freezes, new_coin_balance: result.coin_balance }
  return NextResponse.json(body)
}
