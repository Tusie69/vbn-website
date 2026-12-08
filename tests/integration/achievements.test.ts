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

  test('thành tựu có đúng các ô đã định', () => {
    const names = config('achievements')
      .flattenedFields.map((f) => f.name)
      .filter((n) => !['id', 'createdAt', 'updatedAt', '_status', 'slugLocked'].includes(n))
    expect(names.sort()).toEqual(['achievedAt', 'content', 'excerpt', 'featuredImage', 'seo', 'slug', 'title', 'type'].sort())
  })

  test('loại không thuộc bốn loại bị từ chối, thiếu loại cũng bị từ chối', async () => {
    await expect(payload.create({ collection: 'achievements', data: { title: 'Thử', type: 'khac' } })).rejects.toThrow()
    await expect(payload.create({ collection: 'achievements', data: { title: 'Thử' } })).rejects.toThrow()
  })

  test('công bố thành tựu làm mới đường dẫn thành tựu và trang danh sách, bản nháp thì không', async () => {
    await payload.create({ collection: 'achievements', data: { title: 'Bản nháp thử', type: 'du-an', _status: 'draft' } })
    expect(requested).toEqual([])
    await payload.create({ collection: 'achievements', data: { title: 'Giải thử', type: 'giai-thuong', _status: 'published' } })
    expect([...requested].sort()).toEqual(['/thanh-tuu', '/thanh-tuu/giai-thu'])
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
    expect([...requested].sort()).toEqual(['/thu-vien', '/thu-vien/album-da-dang'])
  })
})
