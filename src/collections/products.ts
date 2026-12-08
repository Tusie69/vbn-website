import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { externalUrlField } from '../fields/external-url'
import { seoField } from '../fields/seo'
import { revalidateFor } from '../hooks/revalidate'

/** Trang Sản phẩm theo bảng đường dẫn mục 4 đặc tả. */
export const PRODUCTS_PATH = '/san-pham'

/** Ba nhóm sản phẩm theo mục 5.4 đặc tả; trang Sản phẩm là ba hàng thẻ, mỗi nhóm một hàng. */
export const PRODUCT_GROUPS = [
  { label: 'Đào tạo', value: 'dao-tao' },
  { label: 'Xuất bản', value: 'xuat-ban' },
  { label: 'Hợp tác giáo dục', value: 'hop-tac-giao-duc' },
] as const

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Sản phẩm', plural: 'Sản phẩm' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'group', '_status'] },
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    // Sản phẩm dẫn ra trang riêng của thương hiệu, không có trang trong website này.
    afterChange: [revalidateFor(() => [PRODUCTS_PATH])],
  },
  fields: [
    {
      name: 'group',
      type: 'select',
      label: 'Nhóm',
      required: true,
      options: [...PRODUCT_GROUPS],
      admin: { description: 'Trang Sản phẩm chia ba nhóm này, mỗi nhóm một hàng thẻ.' },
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
