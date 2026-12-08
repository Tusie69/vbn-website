import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { externalUrlField } from '../fields/external-url'
import { seoField } from '../fields/seo'
import { revalidateFor } from '../hooks/revalidate'

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Sản phẩm', plural: 'Sản phẩm' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'group', '_status'] },
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    // Sản phẩm dẫn ra trang riêng của thương hiệu, không có trang trong website này.
    afterChange: [revalidateFor(() => ['/san-pham'])],
  },
  fields: [
    {
      name: 'group',
      type: 'text',
      label: 'Nhóm',
      localized: true,
      admin: { description: 'Tên nhóm để gom các sản phẩm cùng loại trên trang Sản phẩm. Để trống nếu sản phẩm đứng riêng.' },
    },
    { name: 'title', type: 'text', label: 'Tên', required: true, localized: true },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      label: 'Logo',
      admin: { description: 'Logo nhận mọi loại ảnh; nên dùng ảnh nền trong suốt.' },
    },
    { name: 'description', type: 'textarea', label: 'Mô tả', localized: true, maxLength: 300 },
    externalUrlField({
      name: 'website',
      label: 'Địa chỉ web riêng',
      required: true,
      description: 'Trang riêng của thương hiệu, ví dụ trang bán sách. Bắt buộc, vì khối sản phẩm luôn dẫn người đọc sang đó.',
    }),
    seoField(),
  ],
}
