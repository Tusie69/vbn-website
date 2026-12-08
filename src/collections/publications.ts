import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { externalUrlField } from '../fields/external-url'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateFor } from '../hooks/revalidate'

export const PUBLICATION_TYPES = [
  { label: 'Sách', value: 'sach' },
  { label: 'Kỷ yếu', value: 'ky-yeu' },
  { label: 'Báo cáo', value: 'bao-cao' },
] as const

export const Publications: CollectionConfig = {
  slug: 'publications',
  labels: { singular: 'Ấn phẩm khác', plural: 'Ấn phẩm khác' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'type', 'year', '_status'] },
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    afterChange: [
      revalidateFor((doc) => {
        const { slug } = doc as { slug?: string }
        return [slug && `/an-pham/${slug}`, '/an-pham'].filter((p): p is string => Boolean(p))
      }),
    ],
  },
  fields: [
    {
      name: 'type',
      type: 'select',
      label: 'Loại',
      required: true,
      options: [...PUBLICATION_TYPES],
      admin: { description: 'Dùng cho bộ lọc trên trang Ấn phẩm.' },
    },
    { name: 'title', type: 'text', label: 'Tên', required: true, localized: true },
    slugField(),
    { name: 'year', type: 'number', label: 'Năm', admin: { description: 'Năm xuất bản.' } },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Ảnh bìa',
      filterOptions: { kind: { equals: 'cover' } },
      admin: { description: 'Chọn ảnh thuộc loại Bìa ấn phẩm (3:4).' },
    },
    { name: 'description', type: 'richText', label: 'Mô tả', localized: true },
    {
      name: 'previewFile',
      type: 'upload',
      relationTo: 'documents',
      label: 'File xem trước',
      admin: { description: 'Tệp PDF vài trang đầu cho người đọc xem thử. Để trống nếu không có.' },
    },
    externalUrlField({
      name: 'purchaseUrl',
      label: 'Nơi mua',
      description: 'Đường dẫn tới nơi bán ấn phẩm. Để trống nếu ấn phẩm không bán.',
    }),
    seoField(),
  ],
}
