import { useState } from 'react'
import { motion } from 'framer-motion'
import type { Profile } from '../lib/database.types'
import { supabase } from '../lib/supabase'
import { splitEvenly } from '../lib/balances'

interface Props {
  groupId: string
  members: Profile[]
  payerId: string
  onClose: () => void
  onSaved: () => void
}

export function AddExpenseModal({ groupId, members, payerId, onClose, onSaved }: Props) {
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [selected, setSelected] = useState<Set<string>>(new Set(members.map((m) => m.id)))
  const [saving, setSaving] = useState(false)

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const save = async () => {
    const amt = parseFloat(amount)
    if (!amt || amt <= 0 || selected.size === 0) return
    setSaving(true)

    const { data: expense, error } = await supabase
      .from('expenses')
      .insert({
        group_id: groupId,
        paid_by: payerId,
        amount: amt,
        description: description.trim() || null,
        expense_date: date,
      })
      .select('*')
      .single()

    if (error || !expense) {
      setSaving(false)
      return
    }

    const shares = splitEvenly(amt, Array.from(selected))
    const rows = Object.entries(shares).map(([user_id, share_amount]) => ({
      expense_id: expense.id,
      user_id,
      share_amount,
    }))
    await supabase.from('expense_shares').insert(rows)

    // Telegram notification is fired server-side by a DB trigger (see supabase/triggers.sql)

    setSaving(false)
    onSaved()
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-border bg-surface p-6 sm:rounded-3xl"
      >
        <h2 className="font-display text-lg font-semibold text-text">Log a fuel expense</h2>

        <label className="mt-5 block text-xs font-medium text-text-muted">Amount (₹)</label>
        <input
          autoFocus
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="digit-tabular mt-1 w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-lg text-text outline-none focus:border-amber"
        />

        <label className="mt-4 block text-xs font-medium text-text-muted">What for (optional)</label>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Full tank, Petrol bunk near college…"
          className="mt-1 w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm text-text outline-none focus:border-amber"
        />

        <label className="mt-4 block text-xs font-medium text-text-muted">Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="mt-1 w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm text-text outline-none focus:border-amber"
        />

        <p className="mt-4 text-xs font-medium text-text-muted">Split between</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {members.map((m) => (
            <button
              key={m.id}
              onClick={() => toggle(m.id)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                selected.has(m.id)
                  ? 'border-amber bg-amber/15 text-amber'
                  : 'border-border text-text-muted hover:border-text-muted'
              }`}
            >
              {m.full_name}
            </button>
          ))}
        </div>

        <div className="mt-6 flex gap-2">
          <button
            onClick={save}
            disabled={saving}
            className="flex-1 rounded-lg bg-amber py-2.5 text-sm font-semibold text-ink hover:bg-amber-dim disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save expense'}
          </button>
          <button onClick={onClose} className="rounded-lg border border-border px-4 py-2.5 text-sm text-text-muted">
            Cancel
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
