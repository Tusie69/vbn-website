import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { closeTestPayload, getTestPayload, type TestPayload, resetTestData } from './support/payload'

let payload: TestPayload

beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(async () => {
  await resetTestData(payload)
})
afterAll(closeTestPayload)

const create = (title: string, data: Record<string, unknown> = {}) =>
  payload.create({ collection: 'kiem-thu-trang', data: { title, ...data } })

describe('slugField', () => {
  test('sinh slug từ tiêu đề khi tạo', async () => {
    const doc = await create('Hội đồng khoa học')
    expect(doc.slug).toBe('hoi-dong-khoa-hoc')
  })

  test('slug nhập tay cũng được chuẩn hóa', async () => {
    const doc = await create('Bất kỳ', { slug: 'Tin Tức Mới!' })
    expect(doc.slug).toBe('tin-tuc-moi')
  })

  test('hai tiêu đề giống nhau cho hai slug khác nhau', async () => {
    const first = await create('Giới thiệu')
    const second = await create('Giới thiệu')
    const third = await create('Giới thiệu')
    expect(first.slug).toBe('gioi-thieu')
    expect(second.slug).toBe('gioi-thieu-2')
    expect(third.slug).toBe('gioi-thieu-3')
  })

  test('slug nhập tay trùng cũng được đổi sang slug khác', async () => {
    await create('Một', { slug: 'chung' })
    const other = await create('Hai', { slug: 'chung' })
    expect(other.slug).toBe('chung-2')
  })

  test('lưu lại chính tài liệu không bị coi là trùng với nó', async () => {
    const doc = await create('Giới thiệu')
    const saved = await payload.update({ collection: 'kiem-thu-trang', id: doc.id, data: { title: 'Giới thiệu' } })
    expect(saved.slug).toBe('gioi-thieu')
  })

  test('tiêu đề chỉ có dấu câu hoặc chữ Hán vẫn có slug không rỗng và không trùng', async () => {
    const a = await create('!!!')
    const b = await create('!!!')
    const c = await create('般若研究院')
    for (const doc of [a, b, c]) expect(doc.slug).toMatch(/^muc-[a-z0-9]{6}$/)
    expect(new Set([a.slug, b.slug, c.slug]).size).toBe(3)
  })

  test('xóa trống slug khi chưa công bố thì sinh lại từ tiêu đề', async () => {
    const doc = await create('Tin tức', { slug: 'tam-thoi' })
    const saved = await payload.update({ collection: 'kiem-thu-trang', id: doc.id, data: { slug: '' } })
    expect(saved.slug).toBe('tin-tuc')
  })

  test('cập nhật từng phần trên bản nháp không gửi slug thì giữ slug cũ dù tiêu đề đổi', async () => {
    const doc = await create('Tiêu đề đầu', { _status: 'draft' })
    expect(doc.slug).toBe('tieu-de-dau')
    const saved = await payload.update({ collection: 'kiem-thu-trang', id: doc.id, data: { title: 'Tiêu đề sửa lỗi chính tả' } })
    expect(saved.title).toBe('Tiêu đề sửa lỗi chính tả')
    expect(saved.slug).toBe('tieu-de-dau')
  })

  test('bản nháp được đổi slug thoải mái', async () => {
    const doc = await create('Bài nháp', { _status: 'draft' })
    const saved = await payload.update({ collection: 'kiem-thu-trang', id: doc.id, data: { slug: 'ten-moi' } })
    expect(saved.slug).toBe('ten-moi')
  })

  test('slug không đổi sau khi đã công bố dù sửa tiêu đề hay sửa slug', async () => {
    const doc = await create('Bài đầu tiên', { _status: 'published' })
    expect(doc.slug).toBe('bai-dau-tien')

    const renamed = await payload.update({
      collection: 'kiem-thu-trang',
      id: doc.id,
      data: { title: 'Tiêu đề hoàn toàn mới', slug: 'duong-dan-khac' },
    })
    expect(renamed.title).toBe('Tiêu đề hoàn toàn mới')
    expect(renamed.slug).toBe('bai-dau-tien')

    const cleared = await payload.update({ collection: 'kiem-thu-trang', id: doc.id, data: { slug: '' } })
    expect(cleared.slug).toBe('bai-dau-tien')
  })

  test('slug được chốt ngay lần công bố đầu, không phải lần lưu đầu', async () => {
    const draft = await create('Tiêu đề cũ', { _status: 'draft' })
    const published = await payload.update({
      collection: 'kiem-thu-trang',
      id: draft.id,
      data: { slug: 'chot-luc-cong-bo', _status: 'published' },
    })
    expect(published.slug).toBe('chot-luc-cong-bo')

    const after = await payload.update({ collection: 'kiem-thu-trang', id: draft.id, data: { slug: 'sua-sau' } })
    expect(after.slug).toBe('chot-luc-cong-bo')
  })

  test('đã công bố rồi gỡ về bản nháp thì slug vẫn khóa', async () => {
    const doc = await create('Từng công bố', { _status: 'published' })
    await payload.update({ collection: 'kiem-thu-trang', id: doc.id, data: { _status: 'draft' } })
    const after = await payload.update({ collection: 'kiem-thu-trang', id: doc.id, data: { slug: 'doi-sau-khi-go' } })
    expect(after.slug).toBe('tung-cong-bo')
  })

  test('slug chỉ cần duy nhất trong từng collection', async () => {
    const page = await create('Giới thiệu')
    const note = await payload.create({ collection: 'kiem-thu-ghi-chu', data: { title: 'Giới thiệu' } })
    expect(page.slug).toBe('gioi-thieu')
    expect(note.slug).toBe('gioi-thieu')
  })

  test('cờ slugLocked báo trạng thái khóa cho trang quản trị và không lưu vào database', async () => {
    const draft = await create('Chưa công bố', { _status: 'draft' })
    expect((await payload.findByID({ collection: 'kiem-thu-trang', id: draft.id })).slugLocked).toBe(false)

    const published = await create('Đã công bố', { _status: 'published' })
    expect((await payload.findByID({ collection: 'kiem-thu-trang', id: published.id })).slugLocked).toBe(true)

    await payload.update({ collection: 'kiem-thu-trang', id: published.id, data: { _status: 'draft' } })
    expect((await payload.findByID({ collection: 'kiem-thu-trang', id: published.id })).slugLocked).toBe(true)

    const { rows } = await payload.db.pool.query(
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'kiem_thu_trang' AND column_name = 'slug_locked'",
    )
    expect(rows).toHaveLength(0)
  })

  test('slug được ghi thật vào Postgres', async () => {
    const doc = await create('Ghi thật')
    const { rows } = await payload.db.pool.query('SELECT slug FROM kiem_thu_trang WHERE id = $1', [doc.id])
    expect(rows[0].slug).toBe('ghi-that')
  })
})
