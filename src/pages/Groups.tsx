import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useMyGroups } from '../lib/hooks'
import { supabase } from '../lib/supabase'

const LAST_GROUP_KEY = 'tanksplit_last_group_id'

export default function Groups() {
  const { user, profile, signOut } = useAuth()
  const { groups, loading, refetch } = useMyGroups(user?.id)
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState(false)
  const [newName, setNewName] = useState('')
  const [joinId, setJoinId] = useState('')
  const [joinError, setJoinError] = useState('')

  const openGroup = (id: string) => {
    localStorage.setItem(LAST_GROUP_KEY, id)
    navigate(`/groups/${id}`)
  }

  const createGroup = async () => {
    if (!newName.trim() || !user) return
    const { data: group, error } = await supabase
      .from('groups')
      .insert({ name: newName.trim(), created_by: user.id })
      .select('*')
      .single()
    if (error || !group) return
    await supabase.from('group_members').insert({ group_id: group.id, user_id: user.id })
    setNewName('')
    setCreating(false)
    await refetch()
    openGroup(group.id)
  }

  const joinGroup = async () => {
    if (!joinId.trim() || !user) return
    setJoinError('')
    const { error } = await supabase.from('group_members').insert({
      group_id: joinId.trim(),
      user_id: user.id,
    })
    if (error) {
      setJoinError(
        error.code === '23503'
          ? "That group code doesn't exist. Double-check it with whoever shared it."
          : error.code === '23505'
            ? "You're already in that group."
            : "Couldn't join — check the code and try again."
      )
      return
    }
    const id = joinId.trim()
    setJoinId('')
    setJoining(false)
    await refetch()
    openGroup(id)
  }

  return (
    <div className="min-h-screen bg-ink px-5 pb-24 pt-10">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-text-muted">Riding with</p>
          <h1 className="font-display text-2xl font-semibold text-text">{profile?.full_name ?? 'You'}</h1>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/telegram')}
            className="text-xs text-text-muted underline hover:text-text"
          >
            Telegram
          </button>
          <button onClick={signOut} className="text-xs text-text-muted underline hover:text-text">
            Sign out
          </button>
        </div>
      </header>

      <p className="mb-3 mt-6 text-sm font-medium text-text-muted">Your groups</p>

      {loading ? (
        <p className="text-sm text-text-muted">Loading groups…</p>
      ) : groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center">
          <p className="text-sm text-text-muted">No groups yet. Create one to start splitting fuel costs.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {groups.map((g, i) => (
            <motion.button
              key={g.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => openGroup(g.id)}
              className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4 text-left transition hover:border-amber/40"
            >
              <div>
                <p className="font-display font-semibold text-text">{g.name}</p>
                <p className="text-xs text-text-muted">Tap to view balances & expenses</p>
              </div>
              <span className="text-amber">→</span>
            </motion.button>
          ))}
        </div>
      )}

      {creating ? (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-4">
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Morning Scooty Squad"
            className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm text-text outline-none focus:border-amber"
          />
          <div className="mt-3 flex gap-2">
            <button
              onClick={createGroup}
              className="flex-1 rounded-lg bg-amber py-2 text-sm font-semibold text-ink hover:bg-amber-dim"
            >
              Create group
            </button>
            <button
              onClick={() => setCreating(false)}
              className="rounded-lg border border-border px-4 py-2 text-sm text-text-muted"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setCreating(true)}
          className="mt-6 w-full rounded-2xl border border-dashed border-border py-3 text-sm font-medium text-amber hover:border-amber/50"
        >
          + New group
        </button>
      )}

      {joining ? (
        <div className="mt-3 rounded-2xl border border-border bg-surface p-4">
          <label className="block text-xs font-medium text-text-muted">Group code</label>
          <input
            autoFocus
            value={joinId}
            onChange={(e) => setJoinId(e.target.value)}
            placeholder="Paste the code a friend shared"
            className="mt-1 w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm text-text outline-none focus:border-amber"
          />
          {joinError && <p className="mt-2 text-xs text-rust">{joinError}</p>}
          <div className="mt-3 flex gap-2">
            <button
              onClick={joinGroup}
              className="flex-1 rounded-lg bg-amber py-2 text-sm font-semibold text-ink hover:bg-amber-dim"
            >
              Join group
            </button>
            <button
              onClick={() => {
                setJoining(false)
                setJoinError('')
              }}
              className="rounded-lg border border-border px-4 py-2 text-sm text-text-muted"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setJoining(true)}
          className="mt-3 w-full rounded-2xl border border-dashed border-border py-3 text-sm font-medium text-text-muted hover:border-teal/50 hover:text-teal"
        >
          Join an existing group
        </button>
      )}
    </div>
  )
}
