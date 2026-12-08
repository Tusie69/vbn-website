import type { CollectionConfig } from 'payload'
import { slugField } from '../../../src/fields/slug'
import { seoField } from '../../../src/fields/seo'
import { fillSeoDefaults } from '../../../src/hooks/fill-seo'

/** Collection chỉ dùng cho test: có đủ title, excerpt, slug, SEO và bản nháp như các collection nội dung thật. */
export const testPages: CollectionConfig = {
  slug: 'kiem-thu-trang',
  versions: { drafts: true },
  hooks: { beforeChange: [fillSeoDefaults] },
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
