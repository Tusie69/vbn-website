import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateFor } from '../hooks/revalidate'
import { HOME_PATH, NEWS_PATH, newsCategoryPath, postPath } from '../lib/routes'

export const POST_CATEGORIES = [
  { label: 'Tin tức chung', value: 'tin-tuc-chung' },
  { label: 'Sự kiện của Viện', value: 'su-kien-vbn' },
  { label: 'Cộng đồng học thuật', value: 'cong-dong-hoc-thuat' },
] as const

export const EVENT_CATEGORY = 'su-kien-vbn'

type PostData = { category?: string | null }

const isEvent = (data: PostData | undefined) => data?.category === EVENT_CATEGORY

export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Tin bài', plural: 'Tin bài' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'category', 'publishedAt', '_status'] },
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if (!data) return data
        let next = data
        // Cập nhật từng phần có thể không gửi chuyên mục, nên lấy từ bản đang lưu.
        const category = data.category ?? originalDoc?.category
        // Ô thời gian và địa điểm chỉ thuộc chuyên mục sự kiện; không phải sự kiện thì bỏ giá trị, kẻo còn dữ liệu mồ côi mà trang quản trị không hiện ra.
        if (category !== undefined && !isEvent({ category })) next = { ...next, eventStart: null, eventLocation: null }
        // Ngày đăng tự điền lúc công bố nếu biên tập viên chưa chọn; bản nháp để trống.
        const status = data._status ?? originalDoc?._status
        if (status === 'published' && !(data.publishedAt ?? originalDoc?.publishedAt)) next = { ...next, publishedAt: new Date().toISOString() }
        return next
      },
    ],
    afterChange: [
      revalidateFor((doc) => {
        const { slug, category } = doc as { slug?: string; category?: string }
        return [slug && postPath(slug), NEWS_PATH, HOME_PATH, category && newsCategoryPath(category)].filter((p): p is string => Boolean(p))
      }),
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Tiêu đề', required: true, localized: true },
    slugField(),
    {
      name: 'category',
      type: 'select',
      label: 'Chuyên mục',
      required: true,
      options: [...POST_CATEGORIES],
    },
    {
      name: 'eventStart',
      type: 'date',
      label: 'Thời gian diễn ra',
      admin: {
        description: 'Chỉ dùng cho tin thuộc chuyên mục Sự kiện của Viện.',
        date: { pickerAppearance: 'dayAndTime' },
        condition: (data) => isEvent(data),
      },
      validate: (value: unknown, { data }: { data: PostData }) =>
        isEvent(data) && !value ? 'Tin sự kiện cần có thời gian diễn ra.' : true,
    },
    {
      name: 'eventLocation',
      type: 'text',
      label: 'Địa điểm',
      localized: true,
      admin: {
        description: 'Chỉ dùng cho tin thuộc chuyên mục Sự kiện của Viện.',
        condition: (data) => isEvent(data),
      },
      validate: (value: unknown, { data }: { data: PostData }) =>
        isEvent(data) && (typeof value !== 'string' || value.trim() === '') ? 'Tin sự kiện cần có địa điểm.' : true,
    },
    {
      name: 'publishedAt',
      type: 'date',
      label: 'Ngày đăng',
      admin: { description: 'Dùng để sắp xếp và hiển thị trên trang tin. Để trống thì tự lấy lúc công bố.', date: { pickerAppearance: 'dayAndTime' } },
    },
    { name: 'featured', type: 'checkbox', label: 'Đánh dấu nổi bật', defaultValue: false, admin: { description: 'Tin được đánh dấu sẽ được chọn hiển thị trên trang chủ.' } },
    { name: 'excerpt', type: 'textarea', label: 'Trích dẫn ngắn', localized: true, maxLength: 300 },
    {
      name: 'featuredImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Ảnh đại diện',
      filterOptions: { kind: { equals: 'featured' } },
      admin: { description: 'Chọn ảnh thuộc loại Ảnh đại diện (16:9).' },
    },
    { name: 'content', type: 'richText', label: 'Nội dung', localized: true },
    seoField(),
  ],
}
