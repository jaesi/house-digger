import type { DealType, FloorCategory, Transaction } from '@/types'

const BASE_URL = 'https://apis.data.go.kr/1613000'

// 용산구 법정동 코드
export const YONGSAN_CODE = '11140'

export function getFloorCategory(floor: number): FloorCategory {
  if (floor <= 0) return 'basement'
  if (floor === 1) return 'first'
  if (floor <= 5) return 'low'
  if (floor <= 15) return 'mid'
  return 'high'
}

function parsePrice(raw: string): number {
  return parseInt(raw.replace(/,/g, '').trim()) || 0
}

function parseXmlItems(xml: string): Record<string, string>[] {
  const result: Record<string, string>[] = []
  const itemBlocks = xml.match(/<item>([\s\S]*?)<\/item>/g) ?? []
  for (const block of itemBlocks) {
    const item: Record<string, string> = {}
    const fields = block.match(/<([^/>\s]+)>([^<]*)<\/\1>/g) ?? []
    for (const f of fields) {
      const m = f.match(/<([^/>\s]+)>([^<]*)<\/\1>/)
      if (m) item[m[1]] = m[2].trim()
    }
    result.push(item)
  }
  return result
}

async function fetchMolit(
  endpoint: string,
  serviceKey: string,
  yearMonth: string
): Promise<Record<string, string>[]> {
  const url = new URL(endpoint)
  url.searchParams.set('serviceKey', serviceKey)
  url.searchParams.set('LAWD_CD', YONGSAN_CODE)
  url.searchParams.set('DEAL_YMD', yearMonth)
  url.searchParams.set('numOfRows', '1000')
  url.searchParams.set('pageNo', '1')

  const res = await fetch(url.toString(), {
    next: { revalidate: 3600 },
  })
  if (!res.ok) throw new Error(`MOLIT fetch failed: ${res.status}`)
  const text = await res.text()
  return parseXmlItems(text)
}

export async function fetchAptTrade(
  serviceKey: string,
  yearMonths: string[]
): Promise<Transaction[]> {
  const results: Transaction[] = []

  for (const ym of yearMonths) {
    const items = await fetchMolit(
      `${BASE_URL}/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev`,
      serviceKey,
      ym
    )

    for (const item of items) {
      const floor = parseInt(item['층'] ?? '0')
      const area = parseFloat(item['전용면적'] ?? '0')
      const price = parsePrice(item['거래금액'] ?? '0')
      if (!area || !price) continue

      const year = item['년'] ?? ''
      const month = (item['월'] ?? '').padStart(2, '0')
      const day = (item['일'] ?? '').padStart(2, '0')
      const dong = item['법정동'] ?? ''
      const name = item['아파트'] ?? ''
      const buildYear = parseInt(item['건축연도'] ?? '0')

      results.push({
        id: `buy-${name}-${year}${month}${day}-${floor}`,
        name,
        dong,
        address: `서울특별시 용산구 ${dong} ${name}`,
        floor,
        floorCategory: getFloorCategory(floor),
        area,
        areaPyeong: Math.round((area / 3.3058) * 10) / 10,
        price,
        buildYear,
        dealDate: `${year}-${month}-${day}`,
        dealType: 'buy',
        priceStatus: 'fair',
        pricePerSqm: price / area,
        deviationPct: 0,
      })
    }
  }

  return results
}

export async function fetchAptRent(
  serviceKey: string,
  yearMonths: string[]
): Promise<Transaction[]> {
  const results: Transaction[] = []

  for (const ym of yearMonths) {
    const items = await fetchMolit(
      `${BASE_URL}/RTMSDataSvcAptRent/getRTMSDataSvcAptRent`,
      serviceKey,
      ym
    )

    for (const item of items) {
      const floor = parseInt(item['층'] ?? '0')
      const area = parseFloat(item['전용면적'] ?? '0')
      const deposit = parsePrice(item['보증금액'] ?? '0')
      const monthly = parsePrice(item['월세금액'] ?? '0')
      if (!area || !deposit) continue

      const year = item['년'] ?? ''
      const month = (item['월'] ?? '').padStart(2, '0')
      const day = (item['일'] ?? '').padStart(2, '0')
      const dong = item['법정동'] ?? ''
      const name = item['아파트'] ?? ''
      const buildYear = parseInt(item['건축연도'] ?? '0')
      const dealType: DealType = monthly > 0 ? 'rent' : 'jeonse'

      results.push({
        id: `${dealType}-${name}-${year}${month}${day}-${floor}`,
        name,
        dong,
        address: `서울특별시 용산구 ${dong} ${name}`,
        floor,
        floorCategory: getFloorCategory(floor),
        area,
        areaPyeong: Math.round((area / 3.3058) * 10) / 10,
        price: deposit,
        monthlyRent: monthly || undefined,
        buildYear,
        dealDate: `${year}-${month}-${day}`,
        dealType,
        priceStatus: 'fair',
        pricePerSqm: deposit / area,
        deviationPct: 0,
      })
    }
  }

  return results
}

export function getRecentMonths(n: number): string[] {
  const months: string[] = []
  const now = new Date()
  for (let i = 0; i < n; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push(
      `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`
    )
  }
  return months
}
