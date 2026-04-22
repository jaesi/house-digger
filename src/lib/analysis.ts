import type { Transaction, PriceStatus, PriceSummary, PricesResponse } from '@/types'

const OVER_THRESHOLD = 1.10   // 중앙값 대비 +10% 초과
const UNDER_THRESHOLD = 0.90  // 중앙값 대비 -10% 미만

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}

function getPriceStatus(pricePerSqm: number, medianPerSqm: number): PriceStatus {
  if (medianPerSqm === 0) return 'fair'
  const ratio = pricePerSqm / medianPerSqm
  if (ratio > OVER_THRESHOLD) return 'over'
  if (ratio < UNDER_THRESHOLD) return 'under'
  return 'fair'
}

function buildDistribution(transactions: Transaction[]): { range: string; count: number }[] {
  if (transactions.length === 0) return []

  const prices = transactions.map(t => t.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  if (min === max) return [{ range: `${Math.round(min / 10000)}억`, count: transactions.length }]

  const BUCKETS = 8
  const step = (max - min) / BUCKETS
  const buckets: number[] = new Array(BUCKETS).fill(0)

  for (const t of transactions) {
    const idx = Math.min(Math.floor((t.price - min) / step), BUCKETS - 1)
    buckets[idx]++
  }

  return buckets.map((count, i) => {
    const lo = Math.round((min + i * step) / 10000)
    const hi = Math.round((min + (i + 1) * step) / 10000)
    return { range: `${lo}~${hi}억`, count }
  })
}

export function analyzeTransactions(transactions: Transaction[]): PricesResponse {
  const empty: PriceSummary = {
    medianPricePerSqm: 0,
    avgPricePerSqm: 0,
    totalCount: 0,
    overCount: 0,
    fairCount: 0,
    underCount: 0,
    priceDistribution: [],
  }

  if (transactions.length === 0) {
    return { transactions: [], summary: empty }
  }

  const pricesPerSqm = transactions.map(t => t.pricePerSqm)
  const medianPerSqm = median(pricesPerSqm)
  const avgPerSqm = pricesPerSqm.reduce((a, b) => a + b, 0) / pricesPerSqm.length

  const analyzed: Transaction[] = transactions.map(t => {
    const status = getPriceStatus(t.pricePerSqm, medianPerSqm)
    const deviationPct =
      medianPerSqm > 0
        ? ((t.pricePerSqm - medianPerSqm) / medianPerSqm) * 100
        : 0
    return { ...t, priceStatus: status, deviationPct }
  })

  // 최신 거래일순 정렬
  analyzed.sort((a, b) => b.dealDate.localeCompare(a.dealDate))

  const summary: PriceSummary = {
    medianPricePerSqm: Math.round(medianPerSqm),
    avgPricePerSqm: Math.round(avgPerSqm),
    totalCount: analyzed.length,
    overCount: analyzed.filter(t => t.priceStatus === 'over').length,
    fairCount: analyzed.filter(t => t.priceStatus === 'fair').length,
    underCount: analyzed.filter(t => t.priceStatus === 'under').length,
    priceDistribution: buildDistribution(analyzed),
  }

  return { transactions: analyzed, summary }
}
