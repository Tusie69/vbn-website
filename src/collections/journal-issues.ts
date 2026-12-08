import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateFor } from '../hooks/revalidate'

/** Đường dẫn trang danh sách Tập san theo bảng đường dẫn mục 4 đặc tả. Trang một số nằm dưới đường dẫn này. */
export const JOURNAL_PATH = '/an-pham/tap-san'

/** ISSN in trên bìa có dạng bốn số, gạch ngang, ba số và một ký tự kiểm tra (số hoặc X). */
const ISSN_PATTERN = /^\d{4}-\d{3}[\dX]$/

export const JournalIssues: CollectionConfig = {
  slug: 'journal-issues',
  labels: { singular: 'Số Tập san', plural: 'Số Tập san' },
  // Đường dẫn làm tên hiển thị vì số Tập san không có ô chữ nào khác; ô tìm trong trang quản trị cần một cột chữ.
  admin: { useAsTitle: 'slug', defaultColumns: ['number', 'year', 'issn', '_status'] },
  // Số mới nhất lên đầu, cả trong trang quản trị và trên trang Tập san.
  defaultSort: ['-year', '-number'],
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    afterChange: [
      revalidateFor((doc) => {
        const { slug } = doc as { slug?: string }
        return [slug && `${JOURNAL_PATH}/${slug}`, JOURNAL_PATH].filter((p): p is string => Boolean(p))
      }),
    ],
  },
  fields: [
    { name: 'number', type: 'number', label: 'Số', required: true, min: 1, admin: { description: 'Số thứ tự của kỳ, ví dụ 3.' } },
    { name: 'year', type: 'number', label: 'Năm', required: true, admin: { description: 'Năm xuất bản, ví dụ 2026.' } },
    slugField({ source: (doc) => `so ${doc.number ?? ''} ${doc.year ?? ''}`, sourceLabel: 'số và năm' }),
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Ảnh bìa',
      filterOptions: { kind: { equals: 'cover' } },
      admin: { description: 'Chọn ảnh thuộc loại Bìa ấn phẩm (3:4).' },
    },
    { name: 'introduction', type: 'richText', label: 'Lời giới thiệu', localized: true },
    {
      name: 'issn',
      type: 'text',
      label: 'ISSN',
      admin: { description: 'Dạng 1234-567X. Để trống nếu Tập san chưa được cấp ISSN.' },
      hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value)] },
      validate: (value: unknown) => {
        if (value === undefined || value === null || value === '') return true
        return typeof value === 'string' && ISSN_PATTERN.test(value) ? true : 'ISSN phải có dạng 1234-567X.'
      },
    },
    {
      name: 'pdf',
      type: 'upload',
      relationTo: 'documents',
      label: 'File PDF toàn số',
      admin: { description: 'Tệp PDF của cả số. Để trống nếu chưa có bản điện tử.' },
    },
    {
      name: 'highlights',
      type: 'array',
      label: 'Ba con số nổi bật',
      maxRows: 3,
      admin: {
        description:
          'Ba con số của riêng số này, do biên tập viên nhập, ví dụ số bài hoặc số tác giả. Để trống thì trang không hiện phần này.',
      },
      fields: [
        { name: 'value', type: 'text', label: 'Con số', required: true, admin: { description: 'Chỉ con số, ví dụ 12.' } },
        { name: 'label', type: 'text', label: 'Chú thích', required: true, localized: true, admin: { description: 'Con số đó đếm gì.' } },
      ],
    },
    seoField(),
  ],
}
