import type { Config } from 'payload'

/** Bản dịch Payload còn để tiếng Anh, bù qua i18n.translations (không vá thư viện). */
export const viTranslations = {
  general: {
    collections: 'Nội dung',
  },
}

export const SITE_NAME = 'Viện Bác Nhã'

/** Tiêu đề và mô tả của tab trình duyệt trang quản trị; thay các chuỗi "Payload" mặc định. */
export const adminMeta: NonNullable<NonNullable<Config['admin']>['meta']> = {
  titleSuffix: `- ${SITE_NAME}`,
  description: 'Trang quản trị nội dung của Viện Bác Nhã.',
  openGraph: {
    siteName: SITE_NAME,
    title: `Quản trị ${SITE_NAME}`,
    description: 'Trang quản trị nội dung của Viện Bác Nhã.',
  },
}
