'use client'

import { useState } from 'react'
import type { Transaction, DealType } from '@/types'
import PriceBadge from './PriceBadge'

interface Props {
  transactions: Transaction[]
  dealType: DealType
  onSelect?: (t: Transaction) => void
  selectedId?: string
}

function formatPrice(t: Transaction): string {
  if (t.dealType === 'buy') {
    const eok = t.price / 10000
    return eok >= 1
      ? `${eok % 1 === 0 ? eok : eok.toFixed(1)}억`
      : `${t.price.toLocaleString()}만`
  }
  if (t.dealType === 'rent' && t.monthlyRent) {
    const dep = t.price / 10000 >= 1 ? `${(t.price / 10000).toFixed(0)}억` : `${t.price}만`
    return `${dep} / ${t.monthlyRent}만`
  }
  const eok = t.price / 10000
  return eok >= 1 ? `${eok.toFixed(eok % 1 === 0 ? 0 : 1)}억` : `${t.price.toLocaleString()}만`
}

function floorLabel(t: Transaction): string {
  if (t.floor <= 0) return '반지하'
  return `${t.floor}층`
}

type SortKey = 'date' | 'price' | 'area' | 'deviation'

export default function TransactionList({ transactions, dealType, onSelect, selectedId }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('date')

  const sorted = [...transactions].sort((a, b) => {
    switch (sortKey) {
      case 'price': return b.price - a.price
      case 'area': return b.area - a.area
      case 'deviation': return b.deviationPct - a.deviationPct
      default: return b.dealDate.localeCompare(a.dealDate)
    }
  })

  return (
    <div className="flex flex-col h-full bg-white">
      {/* 정렬 헤더 */}
      <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1 bg-slate-50">
        <span className="text-xs text-slate-500 mr-1">정렬:</span>
        {([
          ['date', '최신순'],
          ['price', '가격순'],
          ['area', '면적순'],
          ['deviation', '편차순'],
        ] as [SortKey, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSortKey(key)}
            className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
              sortKey === key
                ? 'bg-blue-600 text-white'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
          해당 조건의 거래 데이터가 없습니다.
        </div>
      ) : (
        <ul className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {sorted.map(t => (
            <li
              key={t.id}
              onClick={() => onSelect?.(t)}
              className={`px-3 py-3 cursor-pointer hover:bg-slate-50 transition-colors ${
                selectedId === t.id ? 'bg-blue-50 border-l-2 border-blue-500' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 text-sm truncate">{t.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.dong} · {t.areaPyeong}평({t.area.toFixed(1)}㎡) · {floorLabel(t)}
                  </p>
                </div>
                <PriceBadge status={t.priceStatus} deviationPct={t.deviationPct} size="sm" />
              </div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-base font-bold text-slate-900">{formatPrice(t)}</span>
                <span className="text-xs text-slate-400">{t.dealDate}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {t.buildYear > 0 ? `${t.buildYear}년 준공` : ''}{' '}
                · 단가 {t.pricePerSqm.toFixed(0)}만원/㎡
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
