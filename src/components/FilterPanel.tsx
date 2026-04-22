'use client'

import { AREA_PRESETS, FLOOR_LABELS } from '@/types'
import type { Filters, DealType, FloorCategory } from '@/types'

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
  loading: boolean
}

const DEAL_TYPES: { value: DealType; label: string }[] = [
  { value: 'buy', label: '매매' },
  { value: 'jeonse', label: '전세' },
  { value: 'rent', label: '월세' },
]

const FLOOR_CATS: FloorCategory[] = ['basement', 'first', 'low', 'mid', 'high']

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
        active
          ? 'bg-blue-600 text-white border-blue-600'
          : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400'
      }`}
    >
      {children}
    </button>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">{children}</p>
}

export default function FilterPanel({ filters, onChange, loading }: Props) {
  const setDealType = (dealType: DealType) => onChange({ ...filters, dealType })

  const setArea = (min: number, max: number) =>
    onChange({ ...filters, areaMin: min, areaMax: max })

  const toggleFloor = (cat: FloorCategory) => {
    const next = filters.floorCategories.includes(cat)
      ? filters.floorCategories.filter(c => c !== cat)
      : [...filters.floorCategories, cat]
    onChange({ ...filters, floorCategories: next })
  }

  const allFloorsSelected = filters.floorCategories.length === 0

  const selectedPreset = AREA_PRESETS.find(
    p => p.min === filters.areaMin && p.max === filters.areaMax
  )

  return (
    <aside className="w-72 shrink-0 bg-slate-900 text-slate-100 flex flex-col h-full overflow-y-auto">
      <div className="p-4 border-b border-slate-700">
        <h1 className="text-lg font-bold text-white">🏠 House Digger</h1>
        <p className="text-xs text-slate-400 mt-0.5">용산구 부동산 실거래가 분석</p>
      </div>

      <div className="p-4 space-y-6">
        {/* 거래 유형 */}
        <div>
          <SectionLabel>거래 유형</SectionLabel>
          <div className="flex gap-2">
            {DEAL_TYPES.map(dt => (
              <Chip
                key={dt.value}
                active={filters.dealType === dt.value}
                onClick={() => setDealType(dt.value)}
              >
                {dt.label}
              </Chip>
            ))}
          </div>
        </div>

        {/* 면적 */}
        <div>
          <SectionLabel>면적</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <Chip
              active={!selectedPreset && filters.areaMin === 0 && filters.areaMax === 9999}
              onClick={() => setArea(0, 9999)}
            >
              전체
            </Chip>
            {AREA_PRESETS.map(p => (
              <Chip
                key={p.label}
                active={selectedPreset?.label === p.label}
                onClick={() => setArea(p.min, p.max)}
              >
                {p.label}
              </Chip>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <input
              type="number"
              placeholder="최소 ㎡"
              value={filters.areaMin || ''}
              onChange={e => setArea(Number(e.target.value) || 0, filters.areaMax)}
              className="w-full px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <span className="text-slate-500 text-sm shrink-0">~</span>
            <input
              type="number"
              placeholder="최대 ㎡"
              value={filters.areaMax === 9999 ? '' : filters.areaMax}
              onChange={e => setArea(filters.areaMin, Number(e.target.value) || 9999)}
              className="w-full px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* 층 타입 */}
        <div>
          <SectionLabel>층 타입</SectionLabel>
          <div className="flex flex-wrap gap-2">
            <Chip
              active={allFloorsSelected}
              onClick={() => onChange({ ...filters, floorCategories: [] })}
            >
              전체
            </Chip>
            {FLOOR_CATS.map(cat => (
              <Chip
                key={cat}
                active={filters.floorCategories.includes(cat)}
                onClick={() => toggleFloor(cat)}
              >
                {FLOOR_LABELS[cat]}
              </Chip>
            ))}
          </div>
        </div>

        {/* 관리비 - 추후 */}
        <div>
          <SectionLabel>관리비</SectionLabel>
          <div className="rounded-lg border border-dashed border-slate-600 p-3 text-center">
            <p className="text-slate-500 text-xs">직방/다방 연동 후 활성화</p>
            <p className="text-slate-600 text-xs mt-0.5">월 관리비 범위 필터</p>
          </div>
        </div>

        {/* 풀옵션 - 추후 */}
        <div>
          <SectionLabel>풀옵션</SectionLabel>
          <div className="rounded-lg border border-dashed border-slate-600 p-3 text-center">
            <p className="text-slate-500 text-xs">직방/다방 연동 후 활성화</p>
            <p className="text-slate-600 text-xs mt-0.5">에어컨·세탁기·냉장고 등</p>
          </div>
        </div>
      </div>

      {loading && (
        <div className="mt-auto p-4 border-t border-slate-700">
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <span className="w-4 h-4 border-2 border-slate-500 border-t-blue-400 rounded-full animate-spin" />
            데이터 로딩 중...
          </div>
        </div>
      )}
    </aside>
  )
}
