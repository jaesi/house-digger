import { NextRequest, NextResponse } from 'next/server'
import type { Agency } from '@/types'

export async function GET(req: NextRequest) {
  const restKey = process.env.KAKAO_REST_API_KEY
  if (!restKey) {
    return NextResponse.json(
      { error: '카카오 REST API 키가 설정되지 않았습니다.' },
      { status: 500 }
    )
  }

  const { searchParams } = req.nextUrl
  const lat = searchParams.get('lat') ?? '37.5384'
  const lng = searchParams.get('lng') ?? '126.9654'
  const radius = searchParams.get('radius') ?? '1000'

  const url = new URL('https://dapi.kakao.com/v2/local/search/keyword.json')
  url.searchParams.set('query', '공인중개사')
  url.searchParams.set('y', lat)
  url.searchParams.set('x', lng)
  url.searchParams.set('radius', radius)
  url.searchParams.set('size', '15')
  url.searchParams.set('sort', 'distance')

  const res = await fetch(url.toString(), {
    headers: { Authorization: `KakaoAK ${restKey}` },
    next: { revalidate: 3600 },
  })

  if (!res.ok) {
    return NextResponse.json({ error: '카카오 API 오류' }, { status: 502 })
  }

  const data = await res.json()
  const agencies: Agency[] = (data.documents ?? []).map((d: Record<string, string>) => ({
    id: d.id,
    name: d.place_name,
    phone: d.phone,
    address: d.road_address_name || d.address_name,
    lat: parseFloat(d.y),
    lng: parseFloat(d.x),
    placeUrl: d.place_url,
  }))

  return NextResponse.json({ agencies })
}
