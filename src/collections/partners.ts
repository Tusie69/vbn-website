import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { externalUrlField } from '../fields/external-url'
import { seoField } from '../fields/seo'
import { revalidateFor } from '../hooks/revalidate'
import { HOME_PATH, PARTNERS_PATH } from '../lib/routes'

export const PARTNER_GROUPS = [
  { label: 'Trường đại học', value: 'truong-dai-hoc' },
  { label: 'Cộng đồng chuyên môn', value: 'cong-dong-chuyen-mon' },
] as const

export const Partners: CollectionConfig = {
  slug: 'partners',
  labels: { singular: 'Đối tác', plural: 'Đối tác' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'group', 'order', '_status'] },
  defaultSort: 'order',
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    // Đối tác chỉ hiện trong danh sách, không có trang riêng, nên làm mới trang Đối tác và trang chủ (lưới logo section Kết nối chuyên môn).
    afterChange: [revalidateFor(() => [PARTNERS_PATH, HOME_PATH])],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Tên', required: true, localized: true },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      label: 'Logo',
      admin: { description: 'Logo nhận mọi loại ảnh; nên dùng ảnh nền trong suốt.' },
    },
    {
      name: 'group',
      type: 'select',
      label: 'Nhóm',
      required: true,
      options: [...PARTNER_GROUPS],
      admin: { description: 'Trang Đối tác chia hai nhóm này.' },
    },
    externalUrlField({ name: 'website', label: 'Website', description: 'Trang của đối tác. Để trống nếu đối tác không có trang riêng.' }),
    {
      name: 'order',
      type: 'number',
      label: 'Thứ tự',
      admin: { description: 'Số nhỏ hiện trước trong nhóm. Để trống thì xếp sau những đối tác đã có số.' },
    },
    seoField(),
  ],
}
