import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Expense, ExpenseShare, Group, Profile, Settlement } from './database.types'
import { computeBalances, type SimplifiedBalance } from './balances'

export function useMyGroups(userId: string | undefined) {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const { data } = await supabase
      .from('group_members')
      .select('groups(*)')
      .eq('user_id', userId)
    const gs = (data ?? []).map((row) => row.groups as unknown as Group).filter(Boolean)
    setGroups(gs)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    refetch()
  }, [refetch])

  return { groups, loading, refetch }
}

export function useGroupDetail(groupId: string | undefined) {
  const [members, setMembers] = useState<Profile[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [sharesByExpense, setSharesByExpense] = useState<Record<string, ExpenseShare[]>>({})
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    if (!groupId) return
    setLoading(true)

    const [{ data: memberRows }, { data: expenseRows }, { data: settlementRows }] = await Promise.all([
      supabase.from('group_members').select('profiles(*)').eq('group_id', groupId),
      supabase
        .from('expenses')
        .select('*')
        .eq('group_id', groupId)
        .order('expense_date', { ascending: false }),
      supabase.from('settlements').select('*').eq('group_id', groupId),
    ])

    const memberProfiles = (memberRows ?? []).map((r) => r.profiles as unknown as Profile).filter(Boolean)
    setMembers(memberProfiles)
    setExpenses((expenseRows ?? []) as Expense[])
    setSettlements((settlementRows ?? []) as Settlement[])

    const expenseIds = (expenseRows ?? []).map((e) => e.id)
    if (expenseIds.length > 0) {
      const { data: shareRows } = await supabase
        .from('expense_shares')
        .select('*')
        .in('expense_id', expenseIds)
      const grouped: Record<string, ExpenseShare[]> = {}
      for (const s of (shareRows ?? []) as ExpenseShare[]) {
        grouped[s.expense_id] = grouped[s.expense_id] ?? []
        grouped[s.expense_id].push(s)
      }
      setSharesByExpense(grouped)
    } else {
      setSharesByExpense({})
    }

    setLoading(false)
  }, [groupId])

  useEffect(() => {
    refetch()
  }, [refetch])

  const balances: SimplifiedBalance[] = computeBalances(expenses, sharesByExpense, settlements)

  return { members, expenses, sharesByExpense, settlements, balances, loading, refetch }
}
