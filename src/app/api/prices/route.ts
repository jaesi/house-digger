import { NextRequest, NextResponse } from 'next/server'
import { fetchAptTrade, fetchAptRent, getRecentMonths } from '@/lib/molit'
import { analyzeTransactions } from '@/lib/analysis'
import type { DealType, FloorCategory } from '@/types'

export async function GET(req: NextRequest) {
  const serviceKey = process.env.MOLIT_API_KEY
  if (!serviceKey) {
    return NextResponse.json(
      { error: '공공데이터포털 API 키가 설정되지 않았습니다.' },
      { status: 500 }
    )
  }

  const { searchParams } = req.nextUrl
  const dealType = (searchParams.get('dealType') ?? 'buy') as DealType
  const areaMin = parseFloat(searchParams.get('areaMin') ?? '0')
  const areaMax = parseFloat(searchParams.get('areaMax') ?? '9999')
  const floorParam = searchParams.get('floorCategories') ?? ''
  const floorCats = floorParam
    ? (floorParam.split(',') as FloorCategory[])
    : []

  const months = getRecentMonths(6)

  try {
    let transactions =
      dealType === 'buy'
        ? await fetchAptTrade(serviceKey, months)
        : await fetchAptRent(serviceKey, months)

    if (dealType !== 'buy') {
      transactions = transactions.filter(t => t.dealType === dealType)
    }

    if (areaMax < 9999 || areaMin > 0) {
      transactions = transactions.filter(
        t => t.area >= areaMin && t.area <= areaMax
      )
    }

    if (floorCats.length > 0) {
      transactions = transactions.filter(t =>
        floorCats.includes(t.floorCategory)
      )
    }

    const result = analyzeTransactions(transactions)
    return NextResponse.json(result)
  } catch (err) {
    console.error('MOLIT API error:', err)
    return NextResponse.json(
      { error: '데이터를 불러오지 못했습니다.' },
      { status: 500 }
    )
  }
}
