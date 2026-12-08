import path from 'node:path'
import { APIError, type CollectionBeforeValidateHook, type CollectionConfig, type ImageSize } from 'payload'
import sharp from 'sharp'
import { isEditorOrAdmin } from '../access'

export const MEDIA_KINDS = ['featured', 'cover', 'portrait'] as const
type MediaKind = (typeof MEDIA_KINDS)[number]

/** Chiều rộng tối thiểu của ảnh gốc theo quy ước ảnh của dự án. Bìa ấn phẩm không đặt mức tối thiểu. */
const MIN_WIDTH: Partial<Record<MediaKind, { width: number; message: string }>> = {
  featured: {
    width: 1200,
    message: 'Ảnh đại diện phải rộng tối thiểu 1200px (tỉ lệ 16:9). Ảnh bạn tải lên hẹp hơn, hãy chọn ảnh lớn hơn.',
  },
  portrait: {
    width: 600,
    message: 'Ảnh chân dung phải rộng tối thiểu 600px (khung vuông). Ảnh bạn tải lên nhỏ hơn, hãy chọn ảnh lớn hơn.',
  },
}

const webp = { format: 'webp', options: { quality: 80 } } as const

function size(name: string, width: number, height: number): ImageSize {
  return { name, width, height, position: 'centre', formatOptions: webp }
}

const imageSizes: ImageSize[] = [
  size('featured', 1200, 675),
  size('featured-800', 800, 450),
  size('featured-400', 400, 225),
  size('cover', 600, 800),
  size('cover-300', 300, 400),
  size('portrait', 600, 600),
  size('portrait-300', 300, 300),
]

const checkMinimumWidth: CollectionBeforeValidateHook = async ({ data, req, originalDoc }) => {
  const file = req.file
  if (!file || !data) return data

  const kind = (data.kind ?? originalDoc?.kind) as MediaKind | undefined
  const rule = kind ? MIN_WIDTH[kind] : undefined
  if (!rule) return data

  const { width } = await sharp(file.data).metadata()
  if (width !== undefined && width < rule.width) throw new APIError(rule.message, 400, undefined, true)
  return data
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Ảnh', plural: 'Thư viện ảnh' },
  admin: { useAsTitle: 'alt', description: 'Chỉ cần tải ảnh gốc lên; hệ thống tự chuyển sang WebP và cắt các cỡ cần dùng.' },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: { beforeValidate: [checkMinimumWidth] },
  upload: {
    staticDir: path.resolve(process.cwd(), 'media'),
    mimeTypes: ['image/*'],
    imageSizes,
    formatOptions: webp,
    adminThumbnail: 'portrait-300',
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      label: 'Chữ thay thế',
      required: true,
      localized: true,
      admin: { description: 'Mô tả ngắn nội dung ảnh cho người khiếm thị và công cụ tìm kiếm. Bắt buộc.' },
      validate: (value: unknown) =>
        typeof value === 'string' && value.trim() !== '' ? true : 'Vui lòng nhập chữ thay thế cho ảnh.',
    },
    {
      name: 'kind',
      type: 'select',
      label: 'Loại ảnh',
      required: true,
      options: [
        { label: 'Ảnh đại diện (16:9, rộng tối thiểu 1200px)', value: 'featured' },
        { label: 'Bìa ấn phẩm (3:4)', value: 'cover' },
        { label: 'Chân dung (vuông, rộng tối thiểu 600px)', value: 'portrait' },
      ],
      admin: { description: 'Chọn đúng loại để hệ thống kiểm tra kích thước tối thiểu và cắt ảnh cho khớp.' },
    },
  ],
}
