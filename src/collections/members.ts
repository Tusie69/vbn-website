import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateFor } from '../hooks/revalidate'

/** Trang Hội đồng khoa học theo bảng đường dẫn mục 4 đặc tả. Trang một thành viên nằm dưới đường dẫn này. */
export const MEMBERS_PATH = '/gioi-thieu/hoi-dong-khoa-hoc'

export const Members: CollectionConfig = {
  slug: 'members',
  labels: { singular: 'Thành viên', plural: 'Thành viên Hội đồng' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'role', 'order', '_status'] },
  // Trang quản trị xếp đúng thứ tự mà trang Hội đồng sẽ hiện.
  defaultSort: 'order',
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    afterChange: [
      revalidateFor((doc) => {
        const { slug } = doc as { slug?: string }
        return [slug && `${MEMBERS_PATH}/${slug}`, MEMBERS_PATH].filter((p): p is string => Boolean(p))
      }),
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Học hàm và tên', required: true, localized: true },
    slugField(),
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
      label: 'Ảnh chân dung',
      filterOptions: { kind: { equals: 'portrait' } },
      admin: { description: 'Chọn ảnh thuộc loại Chân dung (khung vuông).' },
    },
    { name: 'role', type: 'text', label: 'Chức vụ trong Hội đồng', localized: true },
    { name: 'affiliation', type: 'text', label: 'Đơn vị công tác', localized: true },
    { name: 'bio', type: 'richText', label: 'Tiểu sử', localized: true },
    {
      name: 'works',
      type: 'array',
      label: 'Danh sách công trình',
      admin: {
        description:
          'Công trình ngoài Tập san của Viện, do biên tập viên nhập tay, mỗi dòng một công trình. Bài trong Tập san không nhập ở đây.',
      },
      fields: [{ name: 'title', type: 'text', label: 'Tên công trình', required: true, localized: true }],
    },
    {
      name: 'order',
      type: 'number',
      label: 'Thứ tự hiển thị',
      admin: { description: 'Số nhỏ hiện trước trên trang Hội đồng. Để trống thì xếp sau những người đã có số.' },
    },
    {
      // Đọc ngược từ mảng tác giả của bài Tập san, không lưu cột riêng, nên không có chuyện nhập hai lần lệch nhau.
      name: 'journalArticles',
      type: 'join',
      collection: 'journal-articles',
      on: 'authors.member',
      label: 'Bài Tập san của thành viên',
      admin: {
        description: 'Tự lấy từ những bài Tập san có tên thành viên này trong mảng tác giả, không nhập tay ở đây.',
      },
    },
    seoField(),
  ],
}
