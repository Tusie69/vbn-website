import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { contentBlocks } from '../fields/content-blocks'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateFor } from '../hooks/revalidate'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Trang tĩnh', plural: 'Trang tĩnh' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', '_status'] },
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    afterChange: [
      revalidateFor((doc) => {
        const { slug } = doc as { slug?: string }
        return slug ? [`/${slug}`] : []
      }),
    ],
  },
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
