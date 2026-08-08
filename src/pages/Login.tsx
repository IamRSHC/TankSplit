import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { signInWithGoogle } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-sm text-center"
      >
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber/15">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#f2a93b" strokeWidth="1.75">
            <path
              d="M4 20V8a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v12M4 20h10M4 20H2m12 0h2m4-8 2 2v5a1 1 0 0 1-1 1h-1m0-8h-3V6h1.5L18 9m0 0v3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="8" cy="20" r="0" />
          </svg>
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-text">TankSplit</h1>
        <p className="mt-2 text-sm text-text-muted">
          Split fuel costs with your riding group. No more guessing who paid last.
        </p>

        <button
          onClick={signInWithGoogle}
          className="mt-10 flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-surface-raised py-3 text-sm font-medium text-text transition hover:border-amber/40 hover:bg-surface"
        >
          <svg width="18" height="18" viewBox="0 0 18 18">
            <path
              fill="#4285F4"
              d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.56 2.7-3.87 2.7-6.62z"
            />
            <path
              fill="#34A853"
              d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.96v2.33A9 9 0 0 0 9 18z"
            />
            <path
              fill="#FBBC05"
              d="M3.95 10.7A5.4 5.4 0 0 1 3.66 9c0-.59.1-1.17.29-1.7V4.97H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.03l2.99-2.33z"
            />
            <path
              fill="#EA4335"
              d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.97l2.99 2.33C4.66 5.17 6.65 3.58 9 3.58z"
            />
          </svg>
          Continue with Google
        </button>

        <p className="mt-6 text-xs text-text-muted">
          By continuing you agree this is a college project, not a bank. Settle up responsibly.
        </p>
      </motion.div>
    </div>
  )
}
