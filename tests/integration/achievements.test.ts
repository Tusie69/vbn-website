import type { SanitizedCollectionConfig } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { setRevalidator } from '../../src/hooks/revalidate'
import { shape, shapesOf } from './support/field-shape'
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

const config = (slug: string) => (payload.collections as unknown as Record<string, { config: SanitizedCollectionConfig }>)[slug].config
const asUser = (user: unknown) => ({ user, overrideAccess: false as const })

describe('collection achievements', () => {
  test('thành tựu có đúng bốn loại theo tên trong đặc tả', () => {
    const type = config('achievements').flattenedFields.find((f) => f.name === 'type') as {
      options: { label: string; value: string }[]
      required?: boolean
    }
    expect(type.required).toBe(true)
    expect(type.options).toEqual([
      { label: 'Công trình nghiên cứu', value: 'cong-trinh-nghien-cuu' },
      { label: 'Hội thảo do Viện tổ chức', value: 'hoi-thao-do-vien-to-chuc' },
      { label: 'Dự án', value: 'du-an' },
      { label: 'Giải thưởng', value: 'giai-thuong' },
    ])
  })

  test('thành tựu có đúng các ô mục 6, đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    // Mục 6: tên, mốc thời gian, loại, mô tả ngắn, nội dung, bộ ảnh, video.
    const spec = {
      title: shape('text', { localized: true, required: true }),
      achievedAt: shape('date'),
      type: shape('select', { required: true }),
      excerpt: shape('textarea', { localized: true }),
      content: shape('richText', { localized: true }),
      images: shape('array'),
      videoUrl: shape('text'),
    }
    const structural = { slug: shape('text'), seo: shape('group') }
    // Bổ sung có chủ ý: một ảnh đại diện duy nhất cho trang danh sách thành tựu.
    const deliberate = { featuredImage: shape('upload', { relationTo: 'media' }) }
    expect(shapesOf(config('achievements'))).toEqual({ ...spec, ...structural, ...deliberate })
  })

  test('nhãn trong trang quản trị dùng đúng tên đặc tả', () => {
    const labels = Object.fromEntries(config('achievements').flattenedFields.map((f) => [f.name, (f as { label?: unknown }).label]))
    expect(labels).toMatchObject({ title: 'Tên', achievedAt: 'Mốc thời gian', type: 'Loại', excerpt: 'Mô tả ngắn', content: 'Nội dung', images: 'Bộ ảnh', videoUrl: 'Video' })
  })

  test('thành tựu có bộ ảnh nhiều dòng, mỗi dòng có chú thích', async () => {
    const images = config('achievements').flattenedFields.find((f) => f.name === 'images') as { type: string; fields: { name: string }[] }
    expect(images.type).toBe('array')
    expect(images.fields.map((f) => f.name).filter((n) => n !== 'id').sort()).toEqual(['caption', 'image'])
  })

  test('video của thành tựu là đường dẫn, không phải tệp tải lên; sai dạng URL bị từ chối', async () => {
    const field = config('achievements').flattenedFields.find((f) => f.name === 'videoUrl') as { type: string }
    expect(field.type).toBe('text')
    const base = { title: 'Có video', type: 'du-an', _status: 'published' }
    await expect(payload.create({ collection: 'achievements', data: { ...base, videoUrl: 'khong-phai-url' } })).rejects.toThrow()
    await expect(payload.create({ collection: 'achievements', data: { ...base, videoUrl: 'javascript:alert(1)' } })).rejects.toThrow()
    const ok = await payload.create({ collection: 'achievements', data: { ...base, videoUrl: 'https://video.kiem-thu.test/xem/1' } })
    expect(ok.videoUrl).toBe('https://video.kiem-thu.test/xem/1')
  })

  test('loại không thuộc bốn loại bị từ chối, thiếu loại cũng bị từ chối', async () => {
    await expect(payload.create({ collection: 'achievements', data: { title: 'Thử', type: 'khac' } })).rejects.toThrow()
    await expect(payload.create({ collection: 'achievements', data: { title: 'Thử' } })).rejects.toThrow()
  })

  test('công bố thành tựu làm mới đường dẫn thành tựu và trang danh sách, bản nháp thì không', async () => {
    await payload.create({ collection: 'achievements', data: { title: 'Bản nháp thử', type: 'du-an', _status: 'draft' } })
    expect(requested).toEqual([])
    await payload.create({ collection: 'achievements', data: { title: 'Giải thử', type: 'giai-thuong', _status: 'published' } })
    expect([...requested].sort()).toEqual(['/', '/thanh-tuu', '/thanh-tuu/giai-thu'])
  })

  test('khách không tạo được thành tựu và không thấy bản nháp', async () => {
    await payload.create({ collection: 'achievements', data: { title: 'Nháp', type: 'du-an', _status: 'draft' } })
    const { docs } = await payload.find({ collection: 'achievements', ...asUser(undefined) })
    expect(docs).toHaveLength(0)
    await expect(
      payload.create({ collection: 'achievements', data: { title: 'Của khách', type: 'du-an' }, ...asUser(undefined) }),
    ).rejects.toThrow()
  })
})

describe('collection albums', () => {
  test('album trỏ được tới một tin hoặc một thành tựu liên quan', async () => {
    const post = await payload.create({ collection: 'posts', data: { title: 'Tin liên quan', category: 'tin-tuc-chung' } })
    const achievement = await payload.create({ collection: 'achievements', data: { title: 'Thành tựu liên quan', type: 'du-an' } })

    const a = await payload.create({
      collection: 'albums',
      data: { title: 'Album của tin', related: { relationTo: 'posts', value: post.id } },
    })
    const b = await payload.create({
      collection: 'albums',
      data: { title: 'Album của thành tựu', related: { relationTo: 'achievements', value: achievement.id } },
    })

    const readA = await payload.findByID({ collection: 'albums', id: a.id })
    const readB = await payload.findByID({ collection: 'albums', id: b.id })
    expect(readA.related).toMatchObject({ relationTo: 'posts', value: { id: post.id, title: 'Tin liên quan' } })
    expect(readB.related).toMatchObject({ relationTo: 'achievements', value: { id: achievement.id } })
  })

  test('album có đúng các ô mục 6, đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    // Mục 6: tên sự kiện, ngày, ảnh bìa, bộ ảnh, link video, liên kết tới tin hoặc thành tựu liên quan.
    const spec = {
      title: shape('text', { localized: true, required: true }),
      eventDate: shape('date'),
      coverImage: shape('upload', { relationTo: 'media' }),
      images: shape('array'),
      videoUrl: shape('text'),
      related: shape('relationship', { relationTo: ['posts', 'achievements'] }),
    }
    const structural = { slug: shape('text'), seo: shape('group') }
    // Bổ sung có chủ ý: mô tả ngắn cho trang Thư viện.
    const deliberate = { description: shape('textarea', { localized: true }) }
    expect(shapesOf(config('albums'))).toEqual({ ...spec, ...structural, ...deliberate })
  })

  test('nhãn album dùng đúng tên đặc tả và không trùng nhãn ảnh đại diện', () => {
    const labels = Object.fromEntries(config('albums').flattenedFields.map((f) => [f.name, (f as { label?: unknown }).label]))
    expect(labels).toMatchObject({ title: 'Tên sự kiện', eventDate: 'Ngày', coverImage: 'Ảnh bìa', images: 'Bộ ảnh', videoUrl: 'Link video' })
  })

  test('chú thích ảnh trong bộ ảnh có localized, ảnh bắt buộc', () => {
    for (const slug of ['albums', 'achievements']) {
      const images = config(slug).flattenedFields.find((f) => f.name === 'images') as { fields: { name: string; type: string; localized?: boolean; required?: boolean }[] }
      const rows = Object.fromEntries(images.fields.filter((f) => f.name !== 'id').map((f) => [f.name, f]))
      expect(rows.caption).toMatchObject({ type: 'text', localized: true })
      expect(rows.image).toMatchObject({ type: 'upload', required: true })
    }
  })

  test('đường dẫn video được cắt khoảng trắng đầu cuối trước khi lưu', async () => {
    const doc = await payload.create({
      collection: 'albums',
      data: { title: 'Video có khoảng trắng', _status: 'published', videoUrl: '  https://video.kiem-thu.test/x  ' },
    })
    expect(doc.videoUrl).toBe('https://video.kiem-thu.test/x')
  })

  test('album có ngày sự kiện và link video; link sai dạng bị từ chối', async () => {
    const fields = config('albums').flattenedFields
    expect((fields.find((f) => f.name === 'eventDate') as { type: string }).type).toBe('date')
    expect((fields.find((f) => f.name === 'videoUrl') as { type: string }).type).toBe('text')
    const base = { title: 'Album có video', _status: 'published' }
    await expect(payload.create({ collection: 'albums', data: { ...base, videoUrl: 'abc' } })).rejects.toThrow()
    const ok = await payload.create({
      collection: 'albums',
      data: { ...base, eventDate: '2027-01-15T00:00:00.000Z', videoUrl: 'https://video.kiem-thu.test/album' },
    })
    expect(ok.videoUrl).toBe('https://video.kiem-thu.test/album')
    expect(ok.eventDate).toContain('2027-01-15')
  })

  test('album chỉ có một quan hệ liên quan, không phải hai ô riêng', () => {
    const related = config('albums').flattenedFields.filter((f) => f.type === 'relationship')
    expect(related.map((f) => f.name)).toEqual(['related'])
    expect((related[0] as { relationTo: unknown }).relationTo).toEqual(['posts', 'achievements'])
  })

  test('album không lưu quan hệ trỏ tới collection khác ngoài tin và thành tựu', async () => {
    const doc = await payload.create({
      collection: 'albums',
      data: { title: 'Sai', _status: 'published', related: { relationTo: 'media', value: 1 } },
    })
    expect((await payload.findByID({ collection: 'albums', id: doc.id })).related ?? null).toBeNull()
  })

  test('công bố album làm mới đường dẫn album và trang thư viện', async () => {
    await payload.create({ collection: 'albums', data: { title: 'Album đã đăng', _status: 'published' } })
    expect([...requested].sort()).toEqual(['/', '/thu-vien', '/thu-vien/album-da-dang'])
  })
})
