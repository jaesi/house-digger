import type { PriceStatus } from '@/types'

interface Props {
  status: PriceStatus
  deviationPct?: number
  size?: 'sm' | 'md'
}

const CONFIG: Record<PriceStatus, { label: string; bg: string; text: string; dot: string }> = {
  over:  { label: '고평가', bg: 'bg-red-100',   text: 'text-red-700',   dot: 'bg-red-500' },
  fair:  { label: '적정가', bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-500' },
  under: { label: '저평가', bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
}

export default function PriceBadge({ status, deviationPct, size = 'md' }: Props) {
  const c = CONFIG[status]
  const sign = deviationPct !== undefined && deviationPct > 0 ? '+' : ''
  const pct = deviationPct !== undefined ? `${sign}${deviationPct.toFixed(1)}%` : ''

  if (size === 'sm') {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
        {c.label}
      </span>
    )
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${c.bg} ${c.text}`}>
      <span className={`w-2 h-2 rounded-full ${c.dot}`} />
      {c.label}
      {pct && <span className="opacity-75">{pct}</span>}
    </span>
  )
}
