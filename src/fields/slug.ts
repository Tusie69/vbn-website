import type { CollectionSlug, Field, FieldHook, PayloadRequest } from 'payload'
import { slugify } from '../lib/slugify'

type Doc = { id?: number | string; slug?: string | null; title?: unknown; _status?: string | null }

/** Lấy chuỗi nguồn để sinh đường dẫn từ bản ghi đang lưu. Mặc định là ô `title`. */
export type SlugSource = (doc: Record<string, unknown>) => unknown

/**
 * Tài liệu đã từng công bố chưa. Collection không có bản nháp thì coi như công bố ngay khi tạo.
 * Tra cả lịch sử phiên bản, vì tài liệu từng công bố rồi gỡ về bản nháp vẫn phải giữ nguyên đường dẫn.
 */
async function hasBeenPublished(args: {
  collection: CollectionSlug
  id: number | string | undefined
  doc: Doc | undefined
  req: PayloadRequest
}): Promise<boolean> {
  const { collection, id, doc, req } = args
  if (id === undefined || !doc) return false

  const config = req.payload.collections[collection]?.config
  if (!config?.versions?.drafts) return true
  if (doc._status === 'published') return true

  const versions = await req.payload.findVersions({
    collection,
    where: { and: [{ parent: { equals: id } }, { 'version._status': { equals: 'published' } }] },
    limit: 1,
    depth: 0,
    pagination: false,
    req,
  })
  return versions.docs.length > 0
}

async function isTaken(args: {
  collection: CollectionSlug
  slug: string
  id: number | string | undefined
  req: PayloadRequest
}): Promise<boolean> {
  const { collection, slug, id, req } = args
  const result = await req.payload.find({
    collection,
    where: id === undefined ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { id: { not_equals: id } }] },
    limit: 1,
    depth: 0,
    pagination: false,
    req,
  })
  return result.docs.length > 0
}

/** Bản ghi đang lưu: giá trị mới ghi đè bản cũ, nhưng cập nhật từng phần (ô không gửi) vẫn lấy được bản cũ. */
function merged(data: Record<string, unknown> | undefined, originalDoc: Record<string, unknown> | undefined): Record<string, unknown> {
  const result: Record<string, unknown> = { ...(originalDoc ?? {}) }
  for (const [key, value] of Object.entries(data ?? {})) if (value !== undefined && value !== null) result[key] = value
  return result
}

const prepareSlug = (source?: SlugSource): FieldHook => async ({ value, data, originalDoc, collection, req }) => {
  if (!collection) return value
  const collectionSlug = collection.slug as CollectionSlug
  const id = originalDoc?.id as number | string | undefined

  if (await hasBeenPublished({ collection: collectionSlug, id, doc: originalDoc, req })) {
    return originalDoc?.slug
  }

  const doc = merged(data as Record<string, unknown> | undefined, originalDoc as Record<string, unknown> | undefined)
  const from = source ? source(doc) : doc.title
  const text = typeof value === 'string' && value.trim() !== '' ? value : String(from ?? '')
  const base = slugify(text)

  let candidate = base
  for (let n = 2; await isTaken({ collection: collectionSlug, slug: candidate, id, req }); n++) {
    candidate = `${base}-${n}`
  }
  return candidate
}

const lockFlag: FieldHook = async ({ originalDoc, data, collection, req }) => {
  if (!collection) return false
  const doc = originalDoc ?? data
  return hasBeenPublished({ collection: collection.slug as CollectionSlug, id: doc?.id, doc, req })
}

/**
 * Trả về hai ô: `slug` và cờ `slugLocked` (chỉ để trang quản trị hiện trạng thái khóa, không lưu vào database).
 *
 * `source` chỉ cần cho collection không có ô `title` — ví dụ số Tập san, nơi đường dẫn ghép từ số và năm;
 * khi đó truyền `sourceLabel` để mô tả trong trang quản trị nói đúng ô nào sinh ra đường dẫn.
 */
export function slugField({ source, sourceLabel = 'tiêu đề' }: { source?: SlugSource; sourceLabel?: string } = {}): Field {
  return {
    type: 'row',
    fields: [
      {
        name: 'slug',
        type: 'text',
        label: 'Đường dẫn',
        unique: true,
        index: true,
        admin: {
          description: `Tự sinh từ ${sourceLabel} nếu để trống. Sau lần công bố đầu tiên, đường dẫn bị khóa để không làm hỏng liên kết đã chia sẻ.`,
          components: { Field: '/components/admin/slug-field#SlugField' },
        },
        hooks: { beforeValidate: [prepareSlug(source)] },
      },
      {
        name: 'slugLocked',
        type: 'checkbox',
        virtual: true,
        admin: { hidden: true },
        hooks: { afterRead: [lockFlag] },
      },
    ],
  }
}
