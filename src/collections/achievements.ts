import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { seoField } from '../fields/seo'
import { imageGalleryField } from '../fields/image-gallery'
import { slugField } from '../fields/slug'
import { videoUrlField } from '../fields/video-url'
import { revalidateFor } from '../hooks/revalidate'
import { ACHIEVEMENTS_PATH, HOME_PATH, achievementPath } from '../lib/routes'

export const ACHIEVEMENT_TYPES = [
  { label: 'Công trình nghiên cứu', value: 'cong-trinh-nghien-cuu' },
  { label: 'Hội thảo do Viện tổ chức', value: 'hoi-thao-do-vien-to-chuc' },
  { label: 'Dự án', value: 'du-an' },
  { label: 'Giải thưởng', value: 'giai-thuong' },
] as const

export const Achievements: CollectionConfig = {
  slug: 'achievements',
  labels: { singular: 'Thành tựu', plural: 'Thành tựu' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'type', 'achievedAt', '_status'] },
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    afterChange: [
      revalidateFor((doc) => {
        const { slug } = doc as { slug?: string }
        return [slug && achievementPath(slug), ACHIEVEMENTS_PATH, HOME_PATH].filter((p): p is string => Boolean(p))
      }),
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Tên', required: true, localized: true },
    slugField(),
    { name: 'type', type: 'select', label: 'Loại', required: true, options: [...ACHIEVEMENT_TYPES], admin: { description: 'Dùng cho bộ lọc trên trang Thành tựu.' } },
    { name: 'achievedAt', type: 'date', label: 'Mốc thời gian', admin: { description: 'Ngày hoàn thành, tổ chức hoặc nhận giải.', date: { pickerAppearance: 'dayOnly' } } },
    { name: 'excerpt', type: 'textarea', label: 'Mô tả ngắn', localized: true, maxLength: 300 },
    { name: 'featuredImage', type: 'upload', relationTo: 'media', label: 'Ảnh đại diện', filterOptions: { kind: { equals: 'featured' } }, admin: { description: 'Chọn ảnh thuộc loại Ảnh đại diện (16:9).' } },
    { name: 'content', type: 'richText', label: 'Nội dung', localized: true },
    imageGalleryField(),
    videoUrlField('Video'),
    seoField(),
  ],
}
