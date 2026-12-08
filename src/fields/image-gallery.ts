import type { Field } from 'payload'

/** Bộ ảnh: danh sách ảnh theo thứ tự, mỗi ảnh có chú thích riêng. */
export function imageGalleryField(): Field {
  return {
    name: 'images',
    type: 'array',
    label: 'Bộ ảnh',
    fields: [
      { name: 'image', type: 'upload', relationTo: 'media', label: 'Ảnh', required: true },
      { name: 'caption', type: 'text', label: 'Chú thích', localized: true },
    ],
  }
}
