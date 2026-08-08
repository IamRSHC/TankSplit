import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { useAuth } from '../context/AuthContext'
import { useGroupDetail, useMyGroups } from '../lib/hooks'
import { AddExpenseModal } from '../components/AddExpenseModal'
import { BalanceGauge } from '../components/BalanceGauge'
import { supabase } from '../lib/supabase'

export default function GroupDetail() {
  const { groupId } = useParams<{ groupId: string }>()
  const { user } = useAuth()
  const { groups } = useMyGroups(user?.id)
  const { members, expenses, balances, loading, refetch } = useGroupDetail(groupId)
  const [showAdd, setShowAdd] = useState(false)
  const [copied, setCopied] = useState(false)
  const navigate = useNavigate()

  const group = groups.find((g) => g.id === groupId)
  const nameFor = (id: string) => members.find((m) => m.id === id)?.full_name ?? 'Someone'

  const copyInviteCode = async () => {
    if (!groupId) return
    await navigator.clipboard.writeText(groupId)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const myBalances = balances.filter((b) => b.owedBy === user?.id || b.owedTo === user?.id)
  const myNet = myBalances.reduce((sum, b) => (b.owedTo === user?.id ? sum + b.amount : sum - b.amount), 0)
  const maxSeen = Math.max(1, ...myBalances.map((b) => b.amount))

  const settleUp = async (otherId: string, amount: number, iOwe: boolean) => {
    if (!user) return
    await supabase.from('settlements').insert({
      group_id: groupId,
      from_user: iOwe ? user.id : otherId,
      to_user: iOwe ? otherId : user.id,
      amount,
    })
    // Telegram notification is fired server-side by a DB trigger (see supabase/triggers.sql)
    refetch()
  }

  return (
    <div className="min-h-screen bg-ink px-5 pb-28 pt-8">
      <header className="mb-6 flex items-center gap-3">
        <button onClick={() => navigate('/groups/list')} className="text-text-muted hover:text-text">
          ←
        </button>
        <div className="flex-1">
          <h1 className="font-display text-xl font-semibold text-text">{group?.name ?? 'Group'}</h1>
          <p className="text-xs text-text-muted">{members.length} members</p>
        </div>
        <button
          onClick={() => navigate(`/groups/${groupId}/stats`)}
          className="rounded-lg border border-border px-3 py-1.5 text-xs text-text-muted hover:text-text"
        >
          Stats
        </button>
        <button
          onClick={copyInviteCode}
          className="rounded-lg border border-border px-3 py-1.5 text-xs text-text-muted hover:border-teal/50 hover:text-teal"
        >
          {copied ? 'Copied ✓' : 'Invite'}
        </button>
      </header>

      <div className="flex justify-center rounded-2xl border border-border bg-surface py-6">
        <BalanceGauge
          ratio={maxSeen === 0 ? 0 : myNet / maxSeen}
          amount={Math.abs(myNet)}
          label={myNet === 0 ? "You're all settled up" : myNet > 0 ? "You're owed overall" : 'You owe overall'}
        />
      </div>

      <p className="mb-3 mt-6 text-sm font-medium text-text-muted">Balances</p>
      {loading ? (
        <p className="text-sm text-text-muted">Loading…</p>
      ) : myBalances.length === 0 ? (
        <p className="text-sm text-text-muted">Everyone's settled up. Nice.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {myBalances.map((b) => {
            const iOwe = b.owedBy === user?.id
            const other = iOwe ? b.owedTo : b.owedBy
            return (
              <div
                key={other}
                className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3"
              >
                <div>
                  <p className="text-sm text-text">
                    {iOwe ? `You owe ${nameFor(other)}` : `${nameFor(other)} owes you`}
                  </p>
                  <p className="digit-tabular text-sm font-semibold" style={{ color: iOwe ? '#e8604c' : '#3fbf8f' }}>
                    ₹{b.amount.toFixed(2)}
                  </p>
                </div>
                <button
                  onClick={() => settleUp(other, b.amount, iOwe)}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs text-text-muted hover:border-amber/50 hover:text-amber"
                >
                  Settle up
                </button>
              </div>
            )
          })}
        </div>
      )}

      <p className="mb-3 mt-8 text-sm font-medium text-text-muted">Recent expenses</p>
      <div className="flex flex-col gap-2">
        {expenses.map((e) => (
          <div key={e.id} className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3">
            <div>
              <p className="text-sm text-text">{e.description || 'Fuel'}</p>
              <p className="text-xs text-text-muted">
                {nameFor(e.paid_by)} • {format(new Date(e.expense_date), 'd MMM yyyy')}
              </p>
            </div>
            <p className="digit-tabular text-sm font-semibold text-amber">₹{Number(e.amount).toFixed(2)}</p>
          </div>
        ))}
        {expenses.length === 0 && <p className="text-sm text-text-muted">No expenses logged yet.</p>}
      </div>

      <button
        onClick={() => setShowAdd(true)}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-amber px-6 py-3 text-sm font-semibold text-ink shadow-lg shadow-amber/20 hover:bg-amber-dim"
      >
        + Add fuel expense
      </button>

      {showAdd && user && (
        <AddExpenseModal
          groupId={groupId!}
          members={members}
          payerId={user.id}
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false)
            refetch()
          }}
        />
      )}
    </div>
  )
}
