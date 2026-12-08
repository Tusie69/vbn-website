import type { CollectionConfig, PayloadRequest } from 'payload'
import { isEditorOrAdmin, publishedOnly } from '../access'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { revalidateFor } from '../hooks/revalidate'
import { JOURNAL_PATH, journalArticlePath, journalIssuePath } from '../lib/routes'

type ArticleData = { pageStart?: number | null }

type IssueRef = { slug?: unknown } | number | string | null | undefined

/**
 * Đường dẫn của số mà bài thuộc về. Tùy độ sâu của lệnh ghi, ô `issue` là cả tài liệu hoặc chỉ là id,
 * nên phải tra thêm khi cần. Tra không được (số đã xóa, không có quyền đọc) thì trả về undefined và
 * ghi log: làm mới trang là việc phụ, không được làm hỏng việc lưu bài.
 */
async function issueSlugOf(issue: IssueRef, req: PayloadRequest): Promise<string | undefined> {
  if (issue === null || issue === undefined) return undefined
  if (typeof issue === 'object') return typeof issue.slug === 'string' ? issue.slug : undefined
  try {
    const doc = await req.payload.findByID({ collection: 'journal-issues', id: issue, depth: 0, req })
    return typeof doc?.slug === 'string' ? doc.slug : undefined
  } catch (error) {
    req.payload.logger.error({ err: error, issue }, 'Không tra được số của bài Tập san để làm mới trang')
    return undefined
  }
}

/**
 * Các trang cần làm mới khi một bài được công bố hoặc gỡ xuống: trang bài, trang số chứa nó
 * (vì trang số liệt kê các bài), và trang danh sách Tập san.
 * Trang bài nằm dưới đường dẫn của số, nên không biết số thì bỏ hai đường dẫn đầu chứ không đoán.
 */
export async function journalArticlePaths(doc: unknown, req: PayloadRequest): Promise<string[]> {
  const { slug, issue } = (doc ?? {}) as { slug?: string; issue?: IssueRef }
  const issueSlug = await issueSlugOf(issue, req)
  return [
    issueSlug && slug && journalArticlePath(issueSlug, slug),
    issueSlug && journalIssuePath(issueSlug),
    JOURNAL_PATH,
  ].filter((p): p is string => Boolean(p))
}

export const JournalArticles: CollectionConfig = {
  slug: 'journal-articles',
  labels: { singular: 'Bài Tập san', plural: 'Bài Tập san' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'issue', 'pageStart', '_status'] },
  versions: { drafts: true },
  access: { read: publishedOnly, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    afterChange: [revalidateFor(journalArticlePaths)],
  },
  fields: [
    {
      name: 'issue',
      type: 'relationship',
      relationTo: 'journal-issues',
      label: 'Thuộc số nào',
      required: true,
      admin: { description: 'Mỗi bài thuộc về đúng một số Tập san.' },
    },
    { name: 'title', type: 'text', label: 'Tên bài', required: true, localized: true },
    slugField(),
    {
      name: 'authors',
      type: 'array',
      label: 'Tác giả',
      required: true,
      minRows: 1,
      admin: {
        description:
          'Thứ tự các dòng chính là thứ tự tác giả in trên bài và trong thẻ trích dẫn, nên hãy xếp đúng thứ tự.',
      },
      fields: [
        {
          name: 'displayName',
          type: 'text',
          label: 'Tên hiển thị kèm học hàm',
          required: true,
          localized: true,
          admin: { description: 'Viết đúng như in trên bài, ví dụ “PGS.TS. Nguyễn Văn A”.' },
        },
        { name: 'affiliation', type: 'text', label: 'Đơn vị công tác', localized: true },
        {
          name: 'member',
          type: 'relationship',
          relationTo: 'members',
          label: 'Thành viên Hội đồng',
          admin: {
            description: 'Chỉ chọn khi tác giả là người của Viện; chọn rồi thì trang của người đó tự hiện bài này.',
          },
        },
      ],
    },
    {
      name: 'abstract',
      type: 'textarea',
      label: 'Tóm tắt',
      required: true,
      localized: true,
      admin: { description: 'Phần tóm tắt in trên bài. Đây là nội dung công khai của bài, nên không được để trống.' },
    },
    {
      name: 'keywords',
      type: 'array',
      label: 'Từ khóa',
      admin: { description: 'Mỗi dòng một từ khóa, như in dưới phần tóm tắt.' },
      fields: [{ name: 'keyword', type: 'text', label: 'Từ khóa', required: true, localized: true }],
    },
    {
      name: 'pageStart',
      type: 'number',
      label: 'Trang bắt đầu',
      min: 1,
      admin: { description: 'Số trang trong số Tập san in.' },
    },
    {
      name: 'pageEnd',
      type: 'number',
      label: 'Trang kết thúc',
      admin: { description: 'Số trang trong số Tập san in, không nhỏ hơn trang bắt đầu.' },
      validate: (value: unknown, { data }: { data: ArticleData }) => {
        if (value === undefined || value === null || value === '') return true
        if (typeof value !== 'number') return 'Trang kết thúc phải là một số.'
        if (value < 1) return 'Số trang phải lớn hơn 0.'
        const start = data?.pageStart
        if (typeof start === 'number' && value < start) return 'Trang kết thúc không được nhỏ hơn trang bắt đầu.'
        return true
      },
    },
    {
      name: 'pdf',
      type: 'upload',
      relationTo: 'documents',
      label: 'File PDF',
      admin: {
        description:
          'Tệp PDF toàn văn của riêng bài này. Để trống nếu bản quyền với tác giả không cho công khai; khi đó trang bài bỏ hẳn thẻ trích dẫn tới PDF.',
      },
    },
    {
      // Khai báo sẵn theo mục 6 đặc tả: bản đầu chỉ đăng tóm tắt kèm PDF, nhưng giữ cột này để sau
      // bật toàn văn HTML lên mà không phải đổi schema và di chuyển dữ liệu.
      name: 'fullText',
      type: 'richText',
      label: 'Toàn văn',
      localized: true,
      admin: { hidden: true },
    },
    seoField(),
  ],
}
