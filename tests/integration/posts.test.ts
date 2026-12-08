import type { SanitizedCollectionConfig } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { setRevalidator } from '../../src/hooks/revalidate'
import { closeTestPayload, getTestPayload, resetTestData, type TestPayload } from './support/payload'

let payload: TestPayload
let requested: string[]
let restore: () => void

beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(async () => {
  await resetTestData(payload)
  requested = []
  restore = setRevalidator((path) => {
    requested.push(path)
  })
})
afterEach(() => restore())
afterAll(closeTestPayload)

const config = () => (payload.collections as unknown as Record<string, { config: SanitizedCollectionConfig }>)['posts'].config
const SYSTEM = ['id', 'createdAt', 'updatedAt', '_status', 'slugLocked']
const fieldNames = () =>
  config()
    .flattenedFields.map((f) => f.name)
    .filter((n) => !SYSTEM.includes(n))
    .sort()
const fieldNamed = (name: string) => {
  const found = config().flattenedFields.find((f) => f.name === name)
  if (!found) throw new Error(`Không có ô ${name}`)
  return found
}
const asUser = (user: unknown) => ({ user, overrideAccess: false as const })

const createPost = (data: Record<string, unknown>) =>
  payload.create({ collection: 'posts', data: { title: 'Bản tin kiểm thử', category: 'tin-tuc-chung', ...data } })

describe('collection posts', () => {
  test('tin bài có đúng các ô mục 6 và không có ô nào ngoài danh sách', () => {
    // Mục 6: tiêu đề, đường dẫn, chuyên mục, ảnh đại diện, trích dẫn ngắn, nội dung, ngày đăng, đánh dấu nổi bật, thời gian và địa điểm (tin sự kiện).
    const spec = ['title', 'slug', 'category', 'featuredImage', 'excerpt', 'content', 'publishedAt', 'featured', 'eventStart', 'eventLocation']
    const structural = ['seo']
    expect(fieldNames()).toEqual([...spec, ...structural].sort())
  })

  test('đánh dấu nổi bật là ô tick, mặc định tắt', async () => {
    const field = fieldNamed('featured') as { type: string; defaultValue?: unknown; label?: unknown }
    expect(field.type).toBe('checkbox')
    expect(field.label).toBe('Đánh dấu nổi bật')
    const doc = await createPost({})
    expect(doc.featured).toBe(false)
    const featured = await createPost({ title: 'Tin nổi bật', featured: true })
    expect(featured.featured).toBe(true)
  })

  test('ba chuyên mục đúng giá trị và nhãn tiếng Việt', () => {
    const options = (fieldNamed('category') as { options: { label: string; value: string }[] }).options
    expect(options.map((o) => o.value)).toEqual(['tin-tuc-chung', 'su-kien-vbn', 'cong-dong-hoc-thuat'])
    expect(options.map((o) => o.label)).toEqual(['Tin tức chung', 'Sự kiện của Viện', 'Cộng đồng học thuật'])
  })

  test('chuyên mục không thuộc danh sách bị từ chối', async () => {
    await expect(createPost({ category: 'khac' })).rejects.toThrow()
  })

  test('tin thuộc chuyên mục su-kien-vbn bắt buộc có thời gian và địa điểm', async () => {
    await expect(createPost({ category: 'su-kien-vbn', _status: 'published' })).rejects.toThrow()
    await expect(
      createPost({ category: 'su-kien-vbn', _status: 'published', eventStart: '2027-03-01T09:00:00.000Z' }),
    ).rejects.toThrow()
    await expect(createPost({ category: 'su-kien-vbn', _status: 'published', eventLocation: 'Hội trường kiểm thử' })).rejects.toThrow()

    const ok = await createPost({
      category: 'su-kien-vbn',
      _status: 'published',
      eventStart: '2027-03-01T09:00:00.000Z',
      eventLocation: 'Hội trường kiểm thử',
    })
    expect(ok.eventLocation).toBe('Hội trường kiểm thử')
  })

  test('tin chuyên mục khác không bắt buộc hai ô đó', async () => {
    const doc = await createPost({ category: 'cong-dong-hoc-thuat', _status: 'published' })
    expect(doc.eventStart ?? null).toBeNull()
  })

  test('tin chuyên mục khác không hiện hai ô đó trên trang quản trị, tin sự kiện thì hiện', () => {
    for (const name of ['eventStart', 'eventLocation']) {
      const condition = (fieldNamed(name).admin as { condition: (data: Record<string, unknown>) => boolean }).condition
      expect(condition({ category: 'su-kien-vbn' })).toBe(true)
      expect(condition({ category: 'tin-tuc-chung' })).toBe(false)
      expect(condition({ category: 'cong-dong-hoc-thuat' })).toBe(false)
      expect(condition({})).toBe(false)
    }
  })

  test('đổi tin sự kiện sang chuyên mục khác thì bỏ thời gian và địa điểm cũ', async () => {
    const doc = await createPost({
      category: 'su-kien-vbn',
      _status: 'published',
      eventStart: '2027-03-01T09:00:00.000Z',
      eventLocation: 'Hội trường kiểm thử',
    })
    const saved = await payload.update({ collection: 'posts', id: doc.id, data: { category: 'tin-tuc-chung' } })
    expect(saved.eventStart ?? null).toBeNull()
    expect(saved.eventLocation ?? null).toBeNull()
  })

  test('slug sinh từ tiêu đề và khóa sau lần công bố đầu', async () => {
    const doc = await createPost({ title: 'Hội thảo kiểm thử', _status: 'published' })
    expect(doc.slug).toBe('hoi-thao-kiem-thu')
    const after = await payload.update({ collection: 'posts', id: doc.id, data: { title: 'Tên khác', slug: 'duong-dan-khac' } })
    expect(after.slug).toBe('hoi-thao-kiem-thu')
  })

  test('công bố một bài gọi revalidate đúng đường dẫn bài và trang danh sách', async () => {
    const doc = await createPost({ title: 'Bài công bố', category: 'cong-dong-hoc-thuat', _status: 'published' })
    expect([...requested].sort()).toEqual(['/tin-tuc', '/tin-tuc/bai-cong-bo', '/tin-tuc/cong-dong-hoc-thuat'])
    expect(doc.slug).toBe('bai-cong-bo')
  })

  test('bản nháp không gọi revalidate', async () => {
    const doc = await createPost({ _status: 'draft' })
    await payload.update({ collection: 'posts', id: doc.id, data: { title: 'Sửa bản nháp' }, draft: true })
    expect(requested).toEqual([])
  })

  test('gỡ bài đã công bố về bản nháp thì làm mới đường dẫn bài', async () => {
    const doc = await createPost({ title: 'Sắp gỡ', _status: 'published' })
    requested.length = 0
    await payload.update({ collection: 'posts', id: doc.id, data: { _status: 'draft' } })
    expect(requested).toContain('/tin-tuc/sap-go')
  })

  test('khách chỉ đọc được bài đã công bố, biên tập viên đọc được cả bản nháp và tạo được bài', async () => {
    await createPost({ title: 'Đã đăng', _status: 'published' })
    await createPost({ title: 'Còn nháp', _status: 'draft' })

    const { docs: asGuest } = await payload.find({ collection: 'posts', ...asUser(undefined) })
    expect(asGuest.map((d) => d.title)).toEqual(['Đã đăng'])

    await payload.create({ collection: 'users', data: { email: 'nen@kiem-thu.local', password: 'mat-khau-thu-nghiem-1' } })
    const created = await payload.create({
      collection: 'users',
      data: { email: 'bien-tap@kiem-thu.local', password: 'mat-khau-thu-nghiem-1', role: 'editor' },
    })
    const editor = { ...created, collection: 'users' }
    const { docs: asEditor } = await payload.find({ collection: 'posts', draft: true, ...asUser(editor) })
    expect(asEditor).toHaveLength(2)
    await payload.create({ collection: 'posts', data: { title: 'Do biên tập viên', category: 'tin-tuc-chung' }, ...asUser(editor) })

    await expect(
      payload.create({ collection: 'posts', data: { title: 'Do khách', category: 'tin-tuc-chung' }, ...asUser(undefined) }),
    ).rejects.toThrow()
  })
})
