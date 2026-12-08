import type { GlobalConfig } from 'payload'
import { isAdmin } from '../access'
import { isHttpUrl } from '../fields/video-url'
import { revalidateGlobalFor } from '../hooks/revalidate'
import { HOME_PATH } from '../lib/routes'

export const SOCIAL_PLATFORMS = [
  { label: 'Facebook', value: 'facebook' },
  { label: 'YouTube', value: 'youtube' },
  { label: 'Zalo', value: 'zalo' },
  { label: 'TikTok', value: 'tiktok' },
  { label: 'LinkedIn', value: 'linkedin' },
] as const

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Thông tin site',
  // Địa chỉ, email, logo, dòng bản quyền hiện ở header và footer mọi trang: đây là cấu hình, không phải nội dung đăng bài.
  // Spec mục 10: biên tập viên chỉ đăng bài, quản trị viên mới đổi được cấu hình. Ai cũng đọc được vì chính trang công khai cần chúng.
  access: { read: () => true, update: isAdmin },
  // Header và footer nằm ở layout gốc, nên làm mới cả layout thay vì từng đường dẫn.
  hooks: { afterChange: [revalidateGlobalFor([HOME_PATH], 'layout')] },
  fields: [
    { name: 'tagline', type: 'text', label: 'Tagline', localized: true },
    { name: 'address', type: 'textarea', label: 'Địa chỉ', localized: true },
    { name: 'email', type: 'email', label: 'Email' },
    { name: 'phone', type: 'text', label: 'Điện thoại' },
    { name: 'openingHours', type: 'text', label: 'Giờ làm việc', localized: true },
    {
      name: 'socialLinks',
      type: 'array',
      label: 'Mạng xã hội',
      fields: [
        { name: 'platform', type: 'select', label: 'Nền tảng', required: true, options: [...SOCIAL_PLATFORMS] },
        {
          name: 'url',
          type: 'text',
          label: 'Đường dẫn',
          required: true,
          admin: { description: 'Địa chỉ trang của Viện, bắt đầu bằng http:// hoặc https://.' },
          hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
          validate: (value: unknown) =>
            typeof value === 'string' && isHttpUrl(value) ? true : 'Đường dẫn phải bắt đầu bằng http:// hoặc https://.',
        },
      ],
    },
    { name: 'copyright', type: 'text', label: 'Dòng bản quyền', localized: true },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      label: 'Logo',
      admin: { description: 'Logo nhận mọi loại ảnh; nên dùng ảnh nền trong suốt.' },
    },
  ],
}
