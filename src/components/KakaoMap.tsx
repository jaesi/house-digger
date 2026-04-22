'use client'

import { useEffect, useRef, useCallback } from 'react'
import type { Transaction, Agency } from '@/types'

declare global {
  interface Window {
    kakao: {
      maps: {
        load: (callback: () => void) => void
        Map: new (container: HTMLElement, options: object) => KakaoMapInstance
        LatLng: new (lat: number, lng: number) => object
        CustomOverlay: new (options: object) => KakaoOverlay
        Marker: new (options: object) => KakaoMarker
        InfoWindow: new (options: object) => KakaoInfoWindow
        services: {
          Geocoder: new () => KakaoGeocoder
          Status: { OK: string }
        }
        event: {
          addListener: (target: object, type: string, handler: () => void) => void
        }
      }
    }
  }
}

interface KakaoMapInstance {
  setCenter: (latlng: object) => void
  getCenter: () => { getLat: () => number; getLng: () => number }
}
interface KakaoOverlay { setMap: (map: KakaoMapInstance | null) => void }
interface KakaoMarker { setMap: (map: KakaoMapInstance | null) => void }
interface KakaoInfoWindow {
  open: (map: KakaoMapInstance, marker: KakaoMarker) => void
  close: () => void
}
interface KakaoGeocoder {
  addressSearch: (
    addr: string,
    cb: (result: { x: string; y: string }[], status: string) => void
  ) => void
}

const STATUS_COLORS = {
  over: '#EF4444',
  fair: '#F59E0B',
  under: '#10B981',
}

interface Props {
  transactions: Transaction[]
  agencies: Agency[]
  showAgencies: boolean
  onTransactionClick?: (t: Transaction) => void
}

// 용산구 중심 좌표
const YONGSAN_CENTER = { lat: 37.5384, lng: 126.9654 }

export default function KakaoMap({ transactions, agencies, showAgencies, onTransactionClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<KakaoMapInstance | null>(null)
  const overlaysRef = useRef<KakaoOverlay[]>([])
  const agencyOverlaysRef = useRef<KakaoOverlay[]>([])
  const geocoderRef = useRef<KakaoGeocoder | null>(null)
  const geocacheRef = useRef<Map<string, { lat: number; lng: number }>>(new Map())
  const geocodeQueueRef = useRef<Array<() => void>>([])
  const geocodingRef = useRef(false)

  const processGeocodeQueue = useCallback(() => {
    if (geocodingRef.current || geocodeQueueRef.current.length === 0) return
    geocodingRef.current = true
    const task = geocodeQueueRef.current.shift()!
    task()
    setTimeout(() => {
      geocodingRef.current = false
      processGeocodeQueue()
    }, 100)
  }, [])

  const placeTransactionOverlay = useCallback(
    (t: Transaction, lat: number, lng: number) => {
      if (!mapRef.current || !window.kakao?.maps) return

      const color = STATUS_COLORS[t.priceStatus]
      const priceLabel =
        t.price / 10000 >= 1
          ? `${(t.price / 10000).toFixed(0)}억`
          : `${t.price}만`

      const div = document.createElement('div')
      div.style.cssText = `
        background:${color};
        color:white;
        padding:2px 6px;
        border-radius:10px;
        font-size:11px;
        font-weight:600;
        white-space:nowrap;
        cursor:pointer;
        box-shadow:0 1px 3px rgba(0,0,0,0.3);
        border:1.5px solid rgba(255,255,255,0.6);
      `
      div.textContent = priceLabel
      div.onclick = () => onTransactionClick?.(t)

      const overlay = new window.kakao.maps.CustomOverlay({
        position: new window.kakao.maps.LatLng(lat, lng),
        content: div,
        yAnchor: 1.2,
      })
      overlay.setMap(mapRef.current)
      overlaysRef.current.push(overlay)
    },
    [onTransactionClick]
  )

  const geocodeAndPlace = useCallback(
    (t: Transaction) => {
      const cached = geocacheRef.current.get(t.name)
      if (cached) {
        placeTransactionOverlay(t, cached.lat, cached.lng)
        return
      }
      geocodeQueueRef.current.push(() => {
        geocoderRef.current?.addressSearch(t.address, (result, status) => {
          if (status === window.kakao.maps.services.Status.OK && result[0]) {
            const coords = { lat: parseFloat(result[0].y), lng: parseFloat(result[0].x) }
            geocacheRef.current.set(t.name, coords)
            placeTransactionOverlay(t, coords.lat, coords.lng)
          }
        })
      })
      processGeocodeQueue()
    },
    [placeTransactionOverlay, processGeocodeQueue]
  )

  // 지도 초기화
  useEffect(() => {
    const init = () => {
      if (!containerRef.current || mapRef.current) return
      mapRef.current = new window.kakao.maps.Map(containerRef.current, {
        center: new window.kakao.maps.LatLng(YONGSAN_CENTER.lat, YONGSAN_CENTER.lng),
        level: 5,
      })
      geocoderRef.current = new window.kakao.maps.services.Geocoder()
    }

    if (window.kakao?.maps) {
      window.kakao.maps.load(init)
    } else {
      const id = setInterval(() => {
        if (window.kakao?.maps) {
          clearInterval(id)
          window.kakao.maps.load(init)
        }
      }, 200)
      return () => clearInterval(id)
    }
  }, [])

  // 거래 마커 업데이트
  useEffect(() => {
    overlaysRef.current.forEach(o => o.setMap(null))
    overlaysRef.current = []

    if (!mapRef.current) return

    // 아파트별 대표 거래만 geocoding (중복 방지)
    const seen = new Set<string>()
    for (const t of transactions) {
      if (!seen.has(t.name)) {
        seen.add(t.name)
        geocodeAndPlace(t)
      }
    }
  }, [transactions, geocodeAndPlace])

  // 중개사 마커 업데이트
  useEffect(() => {
    agencyOverlaysRef.current.forEach(o => o.setMap(null))
    agencyOverlaysRef.current = []

    if (!mapRef.current || !showAgencies) return

    for (const ag of agencies) {
      const div = document.createElement('div')
      div.style.cssText = `
        background:#1e40af;
        color:white;
        padding:2px 7px;
        border-radius:10px;
        font-size:10px;
        font-weight:600;
        cursor:pointer;
        white-space:nowrap;
        box-shadow:0 1px 3px rgba(0,0,0,0.3);
        border:1.5px solid rgba(255,255,255,0.6);
      `
      div.textContent = `🏢 ${ag.name}`
      div.title = ag.address
      div.onclick = () => ag.placeUrl && window.open(ag.placeUrl, '_blank')

      const overlay = new window.kakao.maps.CustomOverlay({
        position: new window.kakao.maps.LatLng(ag.lat, ag.lng),
        content: div,
        yAnchor: 1.2,
      })
      overlay.setMap(mapRef.current)
      agencyOverlaysRef.current.push(overlay)
    }
  }, [agencies, showAgencies])

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full" />
      {/* 범례 */}
      <div className="absolute bottom-4 right-4 bg-white rounded-xl shadow-lg p-3 text-xs space-y-1.5">
        <p className="font-semibold text-slate-700 mb-1">시세 판정 기준</p>
        {[
          { color: '#EF4444', label: '고평가 (중앙값 +10% 초과)' },
          { color: '#F59E0B', label: '적정가 (±10% 이내)' },
          { color: '#10B981', label: '저평가 (중앙값 -10% 미만)' },
        ].map(({ color, label }) => (
          <div key={color} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
            <span className="text-slate-600">{label}</span>
          </div>
        ))}
        {showAgencies && (
          <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 mt-1">
            <span className="w-3 h-3 rounded-full shrink-0 bg-blue-800" />
            <span className="text-slate-600">공인중개사 사무소</span>
          </div>
        )}
      </div>
    </div>
  )
}
