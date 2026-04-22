'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import type { Filters, Transaction, Agency, PriceSummary, PricesResponse } from '@/types'
import FilterPanel from '@/components/FilterPanel'
import TransactionList from '@/components/TransactionList'
import StatsBar from '@/components/StatsBar'

// KakaoMap은 SSR 불가 (window.kakao 사용)
const KakaoMap = dynamic(() => import('@/components/KakaoMap'), { ssr: false })

const DEFAULT_FILTERS: Filters = {
  dealType: 'buy',
  propertyType: 'apt',
  areaMin: 0,
  areaMax: 9999,
  floorCategories: [],
  fullOptions: null,
  maxManagementFee: null,
}

const EMPTY_SUMMARY: PriceSummary = {
  medianPricePerSqm: 0,
  avgPricePerSqm: 0,
  totalCount: 0,
  overCount: 0,
  fairCount: 0,
  underCount: 0,
  priceDistribution: [],
}

export default function DashboardPage() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [summary, setSummary] = useState<PriceSummary>(EMPTY_SUMMARY)
  const [agencies, setAgencies] = useState<Agency[]>([])
  const [showAgencies, setShowAgencies] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const [activePanel, setActivePanel] = useState<'list' | 'both'>('both')

  const fetchPrices = useCallback(async (f: Filters) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        dealType: f.dealType,
        areaMin: String(f.areaMin),
        areaMax: String(f.areaMax),
        floorCategories: f.floorCategories.join(','),
      })
      const res = await fetch(`/api/prices?${params}`)
      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error ?? '데이터 로드 실패')
      }
      const data: PricesResponse = await res.json()
      setTransactions(data.transactions)
      setSummary(data.summary)
    } catch (e) {
      setError(e instanceof Error ? e.message : '알 수 없는 오류')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchAgencies = useCallback(async () => {
    if (agencies.length > 0) {
      setShowAgencies(v => !v)
      return
    }
    try {
      const res = await fetch('/api/agencies')
      if (!res.ok) return
      const data = await res.json()
      setAgencies(data.agencies ?? [])
      setShowAgencies(true)
    } catch {
      // 중개사 데이터 실패 시 무시
    }
  }, [agencies.length])

  useEffect(() => {
    fetchPrices(DEFAULT_FILTERS)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleFilterChange = (f: Filters) => {
    setFilters(f)
    fetchPrices(f)
  }

  const kakaoKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      {/* 좌측 필터 패널 */}
      <FilterPanel filters={filters} onChange={handleFilterChange} loading={loading} />

      {/* 우측 메인 영역 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 상단 통계 바 */}
        {error ? (
          <div className="px-4 py-3 bg-red-50 border-b border-red-200 text-red-700 text-sm">
            ⚠️ {error}
          </div>
        ) : (
          <StatsBar summary={summary} dealType={filters.dealType} />
        )}

        {/* 탭 + 중개사 토글 */}
        <div className="flex items-center justify-between px-3 py-1.5 bg-white border-b border-slate-200">
          <div className="flex gap-1">
            {([['both', '목록 + 지도'], ['list', '목록만']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActivePanel(key)}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  activePanel === key
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            onClick={fetchAgencies}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-sm font-medium border transition-colors ${
              showAgencies
                ? 'bg-blue-100 text-blue-700 border-blue-300'
                : 'bg-white text-slate-600 border-slate-300 hover:border-blue-400'
            }`}
          >
            🏢 {showAgencies ? '중개사 숨기기' : '터줏대감 중개사'}
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 flex min-h-0">
          {/* 거래 목록 */}
          <div
            className={`flex flex-col border-r border-slate-200 bg-white ${
              activePanel === 'list' ? 'flex-1' : 'w-80 shrink-0'
            }`}
          >
            <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 text-xs text-slate-500">
              최근 6개월 실거래가 · 용산구 아파트 {summary.totalCount > 0 && `(${summary.totalCount.toLocaleString()}건)`}
            </div>
            <TransactionList
              transactions={transactions}
              dealType={filters.dealType}
              onSelect={setSelectedTx}
              selectedId={selectedTx?.id}
            />
          </div>

          {/* 지도 */}
          {activePanel === 'both' && (
            <div className="flex-1 relative">
              {!kakaoKey ? (
                <div className="flex h-full items-center justify-center bg-slate-50 text-center px-8">
                  <div>
                    <p className="text-2xl mb-2">🗺️</p>
                    <p className="text-slate-700 font-semibold">카카오맵 API 키 미설정</p>
                    <p className="text-slate-400 text-sm mt-1">
                      .env.local에 NEXT_PUBLIC_KAKAO_MAP_KEY를 설정하면<br />
                      지도 위에 시세 분포를 확인할 수 있습니다.
                    </p>
                  </div>
                </div>
              ) : (
                <KakaoMap
                  transactions={transactions}
                  agencies={agencies}
                  showAgencies={showAgencies}
                  onTransactionClick={setSelectedTx}
                />
              )}

              {/* 선택된 거래 상세 팝업 */}
              {selectedTx && (
                <div className="absolute bottom-4 left-4 bg-white rounded-xl shadow-xl p-4 max-w-xs w-full z-10">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-800">{selectedTx.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {selectedTx.dong} · {selectedTx.areaPyeong}평({selectedTx.area.toFixed(1)}㎡) ·{' '}
                        {selectedTx.floor <= 0 ? '반지하' : `${selectedTx.floor}층`}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedTx(null)}
                      className="text-slate-400 hover:text-slate-600 text-xl leading-none"
                    >
                      ×
                    </button>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-100">
                    <p className="text-lg font-bold text-slate-900">
                      {selectedTx.price >= 10000
                        ? `${(selectedTx.price / 10000).toFixed(1)}억`
                        : `${selectedTx.price.toLocaleString()}만원`}
                      {selectedTx.monthlyRent
                        ? ` / 월 ${selectedTx.monthlyRent}만원`
                        : ''}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      단가 {selectedTx.pricePerSqm.toFixed(0)}만원/㎡ · {selectedTx.dealDate} ·{' '}
                      {selectedTx.buildYear > 0 ? `${selectedTx.buildYear}년 준공` : ''}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          selectedTx.priceStatus === 'over'
                            ? 'bg-red-100 text-red-700'
                            : selectedTx.priceStatus === 'under'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {selectedTx.priceStatus === 'over'
                          ? '고평가'
                          : selectedTx.priceStatus === 'under'
                          ? '저평가'
                          : '적정가'}
                      </span>
                      <span className="text-xs text-slate-500">
                        중앙값 대비{' '}
                        {selectedTx.deviationPct > 0 ? '+' : ''}
                        {selectedTx.deviationPct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
