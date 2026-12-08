import type { Block } from 'payload'
import { externalUrlField } from './external-url'

/**
 * Sáu loại block của trang tĩnh theo mục 6 đặc tả: đoạn văn, ảnh kèm chú thích, danh sách, bảng,
 * khối trích dẫn, khối nút. Danh sách này đóng — thêm loại mới là một quyết định nội dung, không phải
 * việc sửa giao diện — nên người đăng không dựng được bố cục lạ ngoài những gì trang web biết hiển thị.
 */
export function contentBlocks(): Block[] {
  return [paragraph, image, list, table, quote, buttons]
}

const paragraph: Block = {
  slug: 'paragraph',
  labels: { singular: 'Đoạn văn', plural: 'Đoạn văn' },
  fields: [{ name: 'text', type: 'richText', label: 'Nội dung', required: true, localized: true }],
}

const image: Block = {
  slug: 'image',
  labels: { singular: 'Ảnh kèm chú thích', plural: 'Ảnh kèm chú thích' },
  fields: [
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Ảnh',
      required: true,
      admin: { description: 'Ảnh trong thân bài nhận mọi loại ảnh; ảnh hiện theo chiều rộng cột chữ.' },
    },
    { name: 'caption', type: 'text', label: 'Chú thích', localized: true },
  ],
}

const list: Block = {
  slug: 'list',
  labels: { singular: 'Danh sách', plural: 'Danh sách' },
  fields: [
    {
      name: 'items',
      type: 'array',
      label: 'Các mục',
      // minRows một mình không chặn mảng rỗng: Payload bỏ qua nó khi ô không bắt buộc.
      required: true,
      minRows: 1,
      fields: [{ name: 'text', type: 'text', label: 'Mục', required: true, localized: true }],
    },
  ],
}

const table: Block = {
  slug: 'table',
  labels: { singular: 'Bảng', plural: 'Bảng' },
  fields: [
    { name: 'caption', type: 'text', label: 'Chú thích bảng', localized: true },
    {
      name: 'hasHeaderRow',
      type: 'checkbox',
      label: 'Dòng đầu là dòng tiêu đề',
      defaultValue: true,
      admin: { description: 'Bật thì dòng đầu được đọc là tên các cột, cần cho người dùng trình đọc màn hình.' },
    },
    {
      name: 'rows',
      type: 'array',
      label: 'Các dòng',
      required: true,
      minRows: 1,
      fields: [
        {
          name: 'cells',
          type: 'array',
          label: 'Các ô',
          required: true,
          minRows: 1,
          fields: [{ name: 'value', type: 'text', label: 'Ô', localized: true }],
        },
      ],
    },
  ],
}

const quote: Block = {
  slug: 'quote',
  labels: { singular: 'Khối trích dẫn', plural: 'Khối trích dẫn' },
  fields: [
    { name: 'text', type: 'textarea', label: 'Câu trích dẫn', required: true, localized: true },
    { name: 'attribution', type: 'text', label: 'Người nói hoặc nguồn', localized: true },
  ],
}

const buttons: Block = {
  slug: 'buttons',
  labels: { singular: 'Khối nút', plural: 'Khối nút' },
  fields: [
    {
      name: 'buttons',
      type: 'array',
      label: 'Các nút',
      required: true,
      minRows: 1,
      fields: [
        { name: 'label', type: 'text', label: 'Chữ trên nút', required: true, localized: true },
        externalUrlField({ name: 'url', label: 'Đường dẫn', required: true, description: 'Dán đường dẫn đầy đủ, bắt đầu bằng https://.' }),
      ],
    },
  ],
}
