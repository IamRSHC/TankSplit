import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const BOT_USERNAME = import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined

function randomCode() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export default function TelegramConnect() {
  const { profile, user } = useAuth()
  const navigate = useNavigate()
  const [code, setCode] = useState<string | null>(profile?.telegram_link_code ?? null)
  const [generating, setGenerating] = useState(false)

  const generateCode = async () => {
    if (!user) return
    setGenerating(true)
    const newCode = randomCode()
    await supabase.from('profiles').update({ telegram_link_code: newCode }).eq('id', user.id)
    setCode(newCode)
    setGenerating(false)
  }

  const linked = !!profile?.telegram_chat_id

  return (
    <div className="min-h-screen bg-ink px-5 pb-24 pt-8">
      <header className="mb-6 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-text-muted hover:text-text">
          ←
        </button>
        <h1 className="font-display text-xl font-semibold text-text">Telegram notifications</h1>
      </header>

      {linked ? (
        <div className="rounded-2xl border border-teal/30 bg-teal/10 p-5">
          <p className="text-sm font-medium text-teal">✓ Telegram connected</p>
          <p className="mt-1 text-xs text-text-muted">
            You'll get a message whenever an expense or settlement affects your groups.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-5">
          <ol className="list-decimal space-y-3 pl-4 text-sm text-text">
            <li>
              Generate a one-time code below.
            </li>
            <li>
              Open{' '}
              <span className="font-medium text-amber">
                {BOT_USERNAME ? `@${BOT_USERNAME}` : 'the TankSplit bot'}
              </span>{' '}
              on Telegram.
            </li>
            <li>
              Send <span className="digit-tabular text-amber">/start {code ?? 'CODE'}</span> to the bot.
            </li>
          </ol>

          {code ? (
            <div className="digit-tabular mt-5 rounded-xl border border-amber/40 bg-amber/10 py-4 text-center text-2xl font-semibold tracking-widest text-amber">
              {code}
            </div>
          ) : (
            <button
              onClick={generateCode}
              disabled={generating}
              className="mt-5 w-full rounded-lg bg-amber py-2.5 text-sm font-semibold text-ink hover:bg-amber-dim disabled:opacity-50"
            >
              {generating ? 'Generating…' : 'Generate code'}
            </button>
          )}
          <p className="mt-4 text-xs text-text-muted">
            Once linked, this screen will confirm it automatically. Refresh after messaging the bot.
          </p>
        </div>
      )}
    </div>
  )
}
