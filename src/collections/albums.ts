import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateFor } from '../hooks/revalidate'

export const Albums: CollectionConfig = {
  slug: 'albums',
  labels: { singular: 'Album', plural: 'Album' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'related', '_status'] },
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    afterChange: [
      revalidateFor((doc) => {
        const { slug } = doc as { slug?: string }
        return [slug && `/thu-vien/${slug}`, '/thu-vien'].filter((p): p is string => Boolean(p))
      }),
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Tên album', required: true, localized: true },
    slugField(),
    { name: 'description', type: 'textarea', label: 'Mô tả ngắn', localized: true, maxLength: 300 },
    { name: 'coverImage', type: 'upload', relationTo: 'media', label: 'Ảnh đại diện', admin: { description: 'Chọn ảnh thuộc loại Ảnh đại diện (16:9).' } },
    {
      name: 'images',
      type: 'array',
      label: 'Ảnh trong album',
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', label: 'Ảnh', required: true },
        { name: 'caption', type: 'text', label: 'Chú thích', localized: true },
      ],
    },
    {
      name: 'related',
      type: 'relationship',
      relationTo: ['posts', 'achievements'],
      label: 'Tin hoặc thành tựu liên quan',
      admin: { description: 'Chọn một tin bài hoặc một thành tựu mà album này thuộc về.' },
    },
    seoField(),
  ],
}
