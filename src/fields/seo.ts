import type { Field } from 'payload'

export const META_TITLE_MAX = 70
export const META_DESCRIPTION_MAX = 160

export function seoField(): Field {
  return {
    type: 'collapsible',
    label: 'SEO (hiển thị trên Google và khi chia sẻ)',
    admin: {
      initCollapsed: true,
      description: 'Bỏ trống thì hệ thống tự lấy từ tiêu đề và trích dẫn của bài.',
    },
    fields: [
      {
        name: 'seo',
        type: 'group',
        label: false,
        fields: [
          {
            name: 'metaTitle',
            type: 'text',
            label: 'Tiêu đề hiển thị trên Google',
            localized: true,
            maxLength: META_TITLE_MAX,
          },
          {
            name: 'metaDescription',
            type: 'textarea',
            label: 'Mô tả ngắn',
            localized: true,
            maxLength: META_DESCRIPTION_MAX,
          },
          {
            name: 'ogImage',
            type: 'upload',
            relationTo: 'media',
            label: 'Ảnh khi chia sẻ',
          },
        ],
      },
    ],
  }
}
