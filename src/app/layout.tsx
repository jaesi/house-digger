import type { Metadata } from 'next'
import Script from 'next/script'
import { Geist } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

export const metadata: Metadata = {
  title: 'House Digger · 용산구 부동산 대시보드',
  description: '용산구 아파트 실거래가 분석 · 시세 과/적정/저평가 판별',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const kakaoKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY
  return (
    <html lang="ko" className={`${geist.variable} h-full`}>
      <head>
        {kakaoKey && (
          <script
            type="text/javascript"
            src={`//dapi.kakao.com/v2/maps/sdk.js?appkey=${kakaoKey}&libraries=services`}
          />
        )}
      </head>
      <body className="h-full font-sans antialiased">{children}</body>
    </html>
  )
}
