import type { CollectionConfig, GlobalConfig } from 'payload'
import { isAdmin, isEditorOrAdmin, publishedOnly } from '../../../src/access'
import { slugField } from '../../../src/fields/slug'
import { seoField } from '../../../src/fields/seo'

/** Collection chỉ dùng cho test: có đủ title, excerpt, slug, SEO và bản nháp như các collection nội dung thật. */
export const testPages: CollectionConfig = {
  slug: 'kiem-thu-trang',
  versions: { drafts: true },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'excerpt', type: 'textarea' },
    slugField(),
    seoField(),
  ],
}

/** Collection thứ hai, để kiểm tra slug chỉ cần duy nhất trong từng collection. */
export const testNotes: CollectionConfig = {
  slug: 'kiem-thu-ghi-chu',
  versions: { drafts: true },
  fields: [{ name: 'title', type: 'text', required: true }, slugField()],
}

/** Bài viết giả cho test phân quyền: dùng đúng bộ access mà các collection nội dung thật sẽ dùng. */
export const testArticles: CollectionConfig = {
  slug: 'kiem-thu-bai-viet',
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  fields: [{ name: 'title', type: 'text', required: true }],
}

/** Thế chỗ contact-messages (Task 19): khách gửi được, chỉ nhân sự trong CMS đọc được. */
export const testContacts: CollectionConfig = {
  slug: 'kiem-thu-lien-he',
  access: { create: () => true, read: isEditorOrAdmin, update: isAdmin, delete: isAdmin },
  fields: [{ name: 'message', type: 'text' }],
}

/** Thế chỗ site-settings (Task 6): ai cũng đọc, chỉ quản trị viên đổi. */
export const testSettings: GlobalConfig = {
  slug: 'kiem-thu-cau-hinh',
  access: { read: () => true, update: isAdmin },
  fields: [{ name: 'siteName', type: 'text' }],
}
