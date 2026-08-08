import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const SEEN_KEY = 'tanksplit_install_prompt_seen'

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const alreadyStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true

    const alreadySeen = localStorage.getItem(SEEN_KEY) === 'true'

    const handler = (e: Event) => {
      e.preventDefault()
      if (alreadyStandalone || alreadySeen) return
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setVisible(true)
    }

    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const dismiss = () => {
    localStorage.setItem(SEEN_KEY, 'true')
    setVisible(false)
  }

  const install = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    await deferredPrompt.userChoice
    dismiss()
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-4 rounded-2xl border border-border bg-surface-raised p-4 shadow-xl sm:inset-x-auto sm:right-6"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber/15">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f2a93b" strokeWidth="2">
              <path d="M12 3v12m0 0-4-4m4 4 4-4M5 19h14" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="font-display text-sm font-semibold text-text">Install TankSplit</p>
            <p className="text-xs text-text-muted">Add it to your home screen — opens like an app, no browser bar.</p>
          </div>
          <div className="flex shrink-0 flex-col gap-1.5">
            <button
              onClick={install}
              className="rounded-lg bg-amber px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-amber-dim"
            >
              Install
            </button>
            <button onClick={dismiss} className="text-xs text-text-muted hover:text-text">
              Not now
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
