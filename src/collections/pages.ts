import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { contentBlocks } from '../fields/content-blocks'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Trang tĩnh', plural: 'Trang tĩnh' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', '_status'] },
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  // Chưa làm mới trang: bảng đường dẫn mục 4 đặt năm trang tĩnh ở các đường dẫn lồng nhau
  // (/gioi-thieu/..., /an-pham/gui-bai, /lien-he/...), nên Task 11 chốt cách dựng đường dẫn trước.
  // Làm mới vào một đường dẫn đoán sai còn tệ hơn không làm mới.
  fields: [
    { name: 'title', type: 'text', label: 'Tiêu đề', required: true, localized: true },
    slugField(),
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Ảnh bìa',
      filterOptions: { kind: { equals: 'featured' } },
      admin: { description: 'Chọn ảnh thuộc loại Ảnh đại diện (16:9).' },
    },
    {
      name: 'content',
      type: 'blocks',
      label: 'Nội dung',
      localized: true,
      blocks: contentBlocks(),
      admin: { description: 'Ghép trang từ sáu loại khối có sẵn; kéo để đổi thứ tự.' },
    },
    seoField(),
  ],
}
