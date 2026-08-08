import { motion } from 'framer-motion'

interface Props {
  /** -1 (you owe a lot) to 1 (you're owed a lot), 0 = settled */
  ratio: number
  label: string
  amount: number
}

/** A fuel-gauge-style needle: empty (owe) on the left, full (owed) on the right. */
export function BalanceGauge({ ratio, label, amount }: Props) {
  const clamped = Math.max(-1, Math.min(1, ratio))
  const angle = -90 + clamped * 80 // -170deg to -10deg sweep

  const color = amount === 0 ? '#8b90a0' : clamped > 0 ? '#3fbf8f' : '#e8604c'

  return (
    <div className="flex flex-col items-center">
      <svg width="180" height="110" viewBox="0 0 180 110">
        <path d="M20 100 A70 70 0 0 1 160 100" fill="none" stroke="#2c3140" strokeWidth="10" strokeLinecap="round" />
        <path
          d="M20 100 A70 70 0 0 1 160 100"
          fill="none"
          stroke="url(#gaugeGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray="220"
          strokeDashoffset={220 - (Math.abs(clamped) * 110)}
          opacity={0.9}
        />
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e8604c" />
            <stop offset="50%" stopColor="#2c3140" />
            <stop offset="100%" stopColor="#3fbf8f" />
          </linearGradient>
        </defs>
        <motion.line
          x1="90"
          y1="100"
          x2="90"
          y2="35"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ rotate: -90 }}
          animate={{ rotate: angle }}
          transition={{ type: 'spring', stiffness: 60, damping: 12 }}
          style={{ transformOrigin: '90px 100px' }}
        />
        <circle cx="90" cy="100" r="5" fill={color} />
      </svg>
      <p className="digit-tabular -mt-1 text-2xl font-semibold" style={{ color }}>
        ₹{amount.toFixed(2)}
      </p>
      <p className="text-xs text-text-muted">{label}</p>
    </div>
  )
}
