import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { seoField } from '../fields/seo'
import { imageGalleryField } from '../fields/image-gallery'
import { slugField } from '../fields/slug'
import { videoUrlField } from '../fields/video-url'
import { revalidateFor } from '../hooks/revalidate'
import { GALLERY_PATH, HOME_PATH, albumPath } from '../lib/routes'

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
        return [slug && albumPath(slug), GALLERY_PATH, HOME_PATH].filter((p): p is string => Boolean(p))
      }),
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Tên sự kiện', required: true, localized: true },
    slugField(),
    { name: 'eventDate', type: 'date', label: 'Ngày', admin: { description: 'Ngày diễn ra sự kiện.', date: { pickerAppearance: 'dayOnly' } } },
    { name: 'description', type: 'textarea', label: 'Mô tả ngắn', localized: true, maxLength: 300 },
    { name: 'coverImage', type: 'upload', relationTo: 'media', label: 'Ảnh bìa', filterOptions: { kind: { equals: 'featured' } }, admin: { description: 'Chọn ảnh thuộc loại Ảnh đại diện (16:9).' } },
    imageGalleryField(),
    videoUrlField('Link video'),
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
