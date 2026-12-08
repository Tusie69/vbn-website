import path from 'node:path'
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access'

/**
 * Tệp PDF: toàn số Tập san, từng bài, bản xem trước ấn phẩm.
 * Tách khỏi `media` vì `media` chỉ nhận ảnh và bắt buộc chọn loại ảnh để cắt cỡ, không áp được cho tệp.
 * Ai cũng đọc được: mục 6 đặc tả yêu cầu PDF tải được công khai để Google Scholar lấy được toàn văn.
 */
export const Documents: CollectionConfig = {
  slug: 'documents',
  labels: { singular: 'Tài liệu', plural: 'Tài liệu PDF' },
  admin: { useAsTitle: 'title', description: 'Tải tệp PDF lên đây rồi chọn ở ô file của số Tập san, bài Tập san hoặc ấn phẩm.' },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  upload: {
    staticDir: path.resolve(process.cwd(), 'documents'),
    mimeTypes: ['application/pdf'],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Tên tài liệu',
      required: true,
      localized: true,
      admin: { description: 'Tên để tìm lại tệp trong thư viện, ví dụ “Tập san số 3 năm 2026”.' },
    },
  ],
}
