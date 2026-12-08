import { existsSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { closeTestPayload, getTestPayload, type TestPayload, getTestUploadDir, resetTestData } from './support/payload'

let payload: TestPayload

beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(async () => {
  await resetTestData(payload)
})
afterAll(closeTestPayload)

async function png(width: number, height: number) {
  const data = await sharp({
    create: { width, height, channels: 3, background: { r: 120, g: 80, b: 40 } },
  })
    .png()
    .toBuffer()
  return { data, mimetype: 'image/png', name: `anh-${width}x${height}.png`, size: data.length }
}

async function upload(width: number, height: number, data: Record<string, unknown>) {
  return payload.create({ collection: 'media', data, file: await png(width, height) })
}

describe('collection media', () => {
  test('lưu ảnh không có alt bị từ chối', async () => {
    await expect(upload(2400, 1800, { kind: 'featured' })).rejects.toThrow()
    const { rows } = await payload.db.pool.query('SELECT count(*)::int AS n FROM "media"')
    expect(rows[0].n).toBe(0)
  })

  test('alt chỉ toàn khoảng trắng cũng bị từ chối', async () => {
    await expect(upload(2400, 1800, { kind: 'featured', alt: '   ' })).rejects.toThrow()
  })

  test('alt được lưu riêng cho từng ngôn ngữ', async () => {
    const doc = await upload(600, 600, { kind: 'portrait', alt: 'Chân dung viện trưởng' })
    await payload.update({ collection: 'media', id: doc.id, data: { alt: '院長肖像' }, locale: 'zh' })
    expect((await payload.findByID({ collection: 'media', id: doc.id, locale: 'vi' })).alt).toBe('Chân dung viện trưởng')
    expect((await payload.findByID({ collection: 'media', id: doc.id, locale: 'zh' })).alt).toBe('院長肖像')
    const { rows } = await payload.db.pool.query('SELECT _locale AS locale, alt FROM media_locales ORDER BY _locale')
    expect(rows.map((r: { locale: string }) => r.locale)).toEqual(['vi', 'zh'])
  })

  test('ảnh chân dung nhỏ hơn 600px bị từ chối kèm thông báo tiếng Việt', async () => {
    await expect(upload(400, 400, { kind: 'portrait', alt: 'Chân dung' })).rejects.toThrow(/600px/)
    await expect(upload(400, 400, { kind: 'portrait', alt: 'Chân dung' })).rejects.toThrow(/Ảnh chân dung/)
  })

  test('ảnh đại diện hẹp hơn 1200px bị từ chối kèm thông báo tiếng Việt', async () => {
    await expect(upload(1000, 563, { kind: 'featured', alt: 'Ảnh đại diện' })).rejects.toThrow(/1200px/)
  })

  test('ảnh chân dung đúng 600px được chấp nhận', async () => {
    const doc = await upload(600, 600, { kind: 'portrait', alt: 'Chân dung' })
    expect(doc.alt).toBe('Chân dung')
  })

  test('ảnh tải lên sinh đủ các cỡ WebP đã khai báo', async () => {
    const doc = await upload(2400, 1800, { kind: 'featured', alt: 'Ảnh thử' })
    const expected: Record<string, [number, number]> = {
      featured: [1200, 675],
      'featured-800': [800, 450],
      'featured-400': [400, 225],
      cover: [600, 800],
      'cover-300': [300, 400],
      portrait: [600, 600],
      'portrait-300': [300, 300],
    }
    const sizes = doc.sizes as Record<string, { filename?: string; mimeType?: string; width?: number; height?: number }>
    for (const [name, [width, height]] of Object.entries(expected)) {
      const size = sizes[name]
      expect(size?.mimeType, name).toBe('image/webp')
      expect(size?.filename, name).toMatch(/\.webp$/)
      expect([size?.width, size?.height], name).toEqual([width, height])
      expect(existsSync(join(getTestUploadDir(), size!.filename!)), `${name} có trên đĩa`).toBe(true)
    }
    expect(doc.mimeType).toBe('image/webp')
  })
})

describe('phân quyền media', () => {
  test('khách không tải ảnh lên được, biên tập viên thì được', async () => {
    await payload.create({ collection: 'users', data: { email: 'nen@kiem-thu.local', password: 'mat-khau-thu-nghiem-1' } })
    const editor = await payload.create({ collection: 'users', data: { email: 'bt@kiem-thu.local', password: 'mat-khau-thu-nghiem-1' } })
    const file = await png(2400, 1800)
    const data = { kind: 'featured', alt: 'Ảnh thử' }

    await expect(payload.create({ collection: 'media', data, file, user: null, overrideAccess: false })).rejects.toThrow()
    const { rows } = await payload.db.pool.query('SELECT count(*)::int AS n FROM "media"')
    expect(rows[0].n).toBe(0)

    const saved = await payload.create({ collection: 'media', data, file, user: { ...editor, collection: 'users' }, overrideAccess: false })
    expect(saved.id).toBeDefined()
  })
})
