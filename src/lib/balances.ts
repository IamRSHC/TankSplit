import type { Expense, ExpenseShare, Settlement } from './database.types'

export interface PairBalance {
  userA: string
  userB: string
  /** positive => userA owes userB; negative => userB owes userA */
  net: number
}

export interface SimplifiedBalance {
  owedBy: string
  owedTo: string
  amount: number
}

/**
 * Computes net pairwise balances for a group from raw expenses/shares/settlements.
 * Mirrors the `group_balances` SQL view — used for optimistic UI updates
 * before a refetch confirms the server-side numbers.
 */
export function computeBalances(
  expenses: Expense[],
  sharesByExpense: Record<string, ExpenseShare[]>,
  settlements: Settlement[]
): SimplifiedBalance[] {
  const net = new Map<string, number>() // key: `${lesser}|${greater}` -> amount lesser owes greater

  const addMovement = (from: string, to: string, amount: number) => {
    if (from === to) return
    const [a, b] = [from, to].sort()
    const key = `${a}|${b}`
    const sign = from === a ? 1 : -1
    net.set(key, (net.get(key) ?? 0) + sign * amount)
  }

  for (const expense of expenses) {
    const shares = sharesByExpense[expense.id] ?? []
    for (const share of shares) {
      if (share.user_id === expense.paid_by) continue
      addMovement(share.user_id, expense.paid_by, share.share_amount)
    }
  }

  for (const s of settlements) {
    addMovement(s.from_user, s.to_user, s.amount)
  }

  const result: SimplifiedBalance[] = []
  for (const [key, amount] of net.entries()) {
    if (Math.abs(amount) < 0.005) continue
    const [a, b] = key.split('|')
    if (amount > 0) {
      result.push({ owedBy: a, owedTo: b, amount: round2(amount) })
    } else {
      result.push({ owedBy: b, owedTo: a, amount: round2(-amount) })
    }
  }
  return result
}

/** Splits an amount evenly across N participants, distributing rounding remainder to the first N-1 people (last gets the remainder) so the sum always equals the original amount exactly. */
export function splitEvenly(amount: number, participantIds: string[]): Record<string, number> {
  const n = participantIds.length
  if (n === 0) return {}
  const base = Math.floor((amount / n) * 100) / 100
  const shares: Record<string, number> = {}
  let allocated = 0
  participantIds.forEach((id, i) => {
    if (i === n - 1) {
      shares[id] = round2(amount - allocated)
    } else {
      shares[id] = base
      allocated += base
    }
  })
  return shares
}

function round2(n: number) {
  return Math.round(n * 100) / 100
}
