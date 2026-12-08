import config from '@payload-config'
import type { Metadata } from 'next'
import { getPayload } from 'payload'
import type { ReactNode } from 'react'
import { Footer } from '@/components/layout/footer'
import { Header, type HeaderLogo } from '@/components/layout/header'
import { MAIN_CONTENT_ID, SkipLink } from '@/components/layout/skip-link'
import vi from '@/i18n/vi.json' with { type: 'json' }
import type { SiteSetting } from '@/payload-types'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: vi.site.shortName,
}

/**
 * Thông tin site cho header và footer. Global chưa ai lưu, hay database chưa chạy, thì trả về null:
 * khung trang vẫn dựng được và trang công khai không trả lỗi 500 chỉ vì một ô cấu hình còn trống.
 */
async function loadSettings(): Promise<Partial<SiteSetting> | null> {
  try {
    const payload = await getPayload({ config })
    return await payload.findGlobal({ slug: 'site-settings', depth: 1, overrideAccess: false })
  } catch (error) {
    console.error('Không đọc được global site-settings cho khung trang:', error)
    return null
  }
}

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const settings = await loadSettings()
  const logo: HeaderLogo | null = settings?.logo && typeof settings.logo === 'object' ? settings.logo : null

  return (
    <html lang="vi">
      <head>
        {/*
         * Đúng một tệp woff2 subset tiếng Việt được preload (đặc tả mục 7). Khai báo tay chứ không nhờ
         * trình nạp font nào, để chắc chắn chỉ có một yêu cầu font và không có đường dẫn ra Google.
         */}
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          href="/fonts/roboto-vietnamese-variable.woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <SkipLink />
        <Header logo={logo} />
        {/* tabIndex -1 để liên kết bỏ qua menu đưa được tiêu điểm vào đây, không chỉ cuộn tới. */}
        <main id={MAIN_CONTENT_ID} tabIndex={-1}>
          {children}
        </main>
        <Footer settings={settings} />
      </body>
    </html>
  )
}
