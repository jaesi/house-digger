import type { PriceSummary } from '@/types'

interface Props {
  summary: PriceSummary
  dealType: string
}

function formatPrice(wan: number, dealType: string): string {
  if (wan === 0) return '-'
  if (dealType === 'buy') {
    const eok = wan / 10000
    return eok >= 1 ? `${eok.toFixed(1)}억원/㎡` : `${wan.toLocaleString()}만원/㎡`
  }
  return `${wan.toLocaleString()}만원/㎡`
}

export default function StatsBar({ summary, dealType }: Props) {
  const { totalCount, overCount, fairCount, underCount, medianPricePerSqm } = summary

  if (totalCount === 0) return null

  const overPct = Math.round((overCount / totalCount) * 100)
  const fairPct = Math.round((fairCount / totalCount) * 100)
  const underPct = Math.round((underCount / totalCount) * 100)

  return (
    <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-6 text-sm flex-wrap">
      <div className="flex items-center gap-1.5">
        <span className="text-slate-500">거래</span>
        <span className="font-semibold text-slate-800">{totalCount.toLocaleString()}건</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-slate-500">중앙 단가</span>
        <span className="font-semibold text-slate-800">{formatPrice(medianPricePerSqm, dealType)}</span>
      </div>
      <div className="h-4 w-px bg-slate-200" />
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
          <span className="text-slate-600">고평가</span>
          <span className="font-semibold text-red-600">{overCount}</span>
          <span className="text-slate-400 text-xs">({overPct}%)</span>
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          <span className="text-slate-600">적정</span>
          <span className="font-semibold text-amber-600">{fairCount}</span>
          <span className="text-slate-400 text-xs">({fairPct}%)</span>
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span className="text-slate-600">저평가</span>
          <span className="font-semibold text-emerald-600">{underCount}</span>
          <span className="text-slate-400 text-xs">({underPct}%)</span>
        </span>
      </div>
    </div>
  )
}
