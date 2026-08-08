import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import {
  startOfDay, startOfWeek, startOfMonth, startOfQuarter, startOfYear, subYears, isAfter,
} from 'date-fns'
import { useGroupDetail } from '../lib/hooks'

type Period = 'day' | 'week' | 'month' | 'quarter' | 'half-year' | 'year' | 'past-year'

const PERIODS: { key: Period; label: string }[] = [
  { key: 'day', label: 'Today' },
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'This month' },
  { key: 'quarter', label: 'This quarter' },
  { key: 'half-year', label: 'Last 6 months' },
  { key: 'year', label: 'This year' },
  { key: 'past-year', label: 'Past year' },
]

function periodStart(period: Period): Date {
  const now = new Date()
  switch (period) {
    case 'day':
      return startOfDay(now)
    case 'week':
      return startOfWeek(now, { weekStartsOn: 1 })
    case 'month':
      return startOfMonth(now)
    case 'quarter':
      return startOfQuarter(now)
    case 'half-year':
      return new Date(now.getTime() - 182 * 86400000)
    case 'year':
      return startOfYear(now)
    case 'past-year':
      return subYears(now, 2)
  }
}

export default function Stats() {
  const { groupId } = useParams<{ groupId: string }>()
  const navigate = useNavigate()
  const { members, expenses, loading } = useGroupDetail(groupId)
  const [period, setPeriod] = useState<Period>('month')

  const filtered = useMemo(() => {
    const from = period === 'half-year' ? new Date(Date.now() - 182 * 86400000) : periodStart(period)
    const upperBoundExclusive = period === 'past-year' ? subYears(new Date(), 1) : null
    return expenses.filter((e) => {
      const d = new Date(e.expense_date)
      if (!isAfter(d, from) && d.getTime() !== from.getTime()) return false
      if (upperBoundExclusive && isAfter(d, upperBoundExclusive)) return false
      return true
    })
  }, [expenses, period])

  const total = filtered.reduce((s, e) => s + Number(e.amount), 0)
  const nameFor = (id: string) => members.find((m) => m.id === id)?.full_name ?? '?'

  const byMember = useMemo(() => {
    const map = new Map<string, number>()
    for (const e of filtered) {
      map.set(e.paid_by, (map.get(e.paid_by) ?? 0) + Number(e.amount))
    }
    return Array.from(map.entries()).map(([id, amount]) => ({ name: nameFor(id), amount }))
  }, [filtered, members])

  return (
    <div className="min-h-screen bg-ink px-5 pb-24 pt-8">
      <header className="mb-6 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-text-muted hover:text-text">
          ←
        </button>
        <h1 className="font-display text-xl font-semibold text-text">Stats</h1>
      </header>

      <div className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              period === p.key ? 'border-amber bg-amber/15 text-amber' : 'border-border text-text-muted'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-surface p-5">
        <p className="text-xs text-text-muted">Total spent</p>
        <p className="digit-tabular font-display text-3xl font-semibold text-amber">₹{total.toFixed(2)}</p>
        <p className="mt-1 text-xs text-text-muted">{filtered.length} fill-ups</p>
      </div>

      <p className="mb-3 mt-8 text-sm font-medium text-text-muted">Spend by member</p>
      {loading ? (
        <p className="text-sm text-text-muted">Loading…</p>
      ) : byMember.length === 0 ? (
        <p className="text-sm text-text-muted">No expenses in this period.</p>
      ) : (
        <div className="h-52 rounded-2xl border border-border bg-surface p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byMember}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2c3140" />
              <XAxis dataKey="name" stroke="#8b90a0" fontSize={12} />
              <YAxis stroke="#8b90a0" fontSize={12} />
              <Tooltip
                contentStyle={{ background: '#232837', border: '1px solid #2c3140', borderRadius: 8 }}
                labelStyle={{ color: '#f5f3ee' }}
              />
              <Bar dataKey="amount" fill="#f2a93b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
