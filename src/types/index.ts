export type DealType = 'buy' | 'jeonse' | 'rent'
export type FloorCategory = 'basement' | 'first' | 'low' | 'mid' | 'high'
export type PriceStatus = 'over' | 'fair' | 'under'
export type PropertyType = 'apt' | 'officetel' | 'villa'

export interface AreaPreset {
  label: string
  min: number
  max: number
}

export const AREA_PRESETS: AreaPreset[] = [
  { label: '10평 이하', min: 0, max: 33 },
  { label: '10~20평', min: 33, max: 66 },
  { label: '20~30평', min: 66, max: 99 },
  { label: '30~40평', min: 99, max: 132 },
  { label: '40평 이상', min: 132, max: 9999 },
]

export const FLOOR_LABELS: Record<FloorCategory, string> = {
  basement: '반지하',
  first: '1층',
  low: '저층 (2-5층)',
  mid: '중층 (6-15층)',
  high: '고층 (16층+)',
}

export interface Filters {
  dealType: DealType
  propertyType: PropertyType
  areaMin: number
  areaMax: number
  floorCategories: FloorCategory[]
  // 추후 직방/다방 연동 시 활성화
  fullOptions: boolean | null
  maxManagementFee: number | null
}

export interface Transaction {
  id: string
  name: string
  dong: string
  address: string
  floor: number
  floorCategory: FloorCategory
  area: number        // 전용면적 ㎡
  areaPyeong: number  // 평
  price: number       // 만원 (매매가 or 보증금)
  monthlyRent?: number
  buildYear: number
  dealDate: string
  dealType: DealType
  priceStatus: PriceStatus
  pricePerSqm: number  // 만원/㎡
  deviationPct: number // % vs median
}

export interface Agency {
  id: string
  name: string
  phone: string
  address: string
  lat: number
  lng: number
  placeUrl?: string
}

export interface PriceSummary {
  medianPricePerSqm: number
  avgPricePerSqm: number
  totalCount: number
  overCount: number
  fairCount: number
  underCount: number
  priceDistribution: { range: string; count: number }[]
}

export interface PricesResponse {
  transactions: Transaction[]
  summary: PriceSummary
}
