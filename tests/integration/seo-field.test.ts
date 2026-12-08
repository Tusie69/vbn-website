import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { closeTestPayload, getTestPayload, resetTestData, type TestPayload } from './support/payload'

let payload: TestPayload

beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(async () => {
  await resetTestData(payload)
})
afterAll(closeTestPayload)

describe('seoField', () => {
  test('metaTitle và metaDescription lưu riêng cho từng ngôn ngữ', async () => {
    const doc = await payload.create({
      collection: 'kiem-thu-trang',
      data: { title: 'Giới thiệu', seo: { metaTitle: 'Tiêu đề Google', metaDescription: 'Mô tả tiếng Việt' } },
    })
    await payload.update({
      collection: 'kiem-thu-trang',
      id: doc.id,
      data: { seo: { metaTitle: '谷歌标题', metaDescription: '中文描述' } },
      locale: 'zh',
    })
    const vi = await payload.findByID({ collection: 'kiem-thu-trang', id: doc.id, locale: 'vi' })
    const zh = await payload.findByID({ collection: 'kiem-thu-trang', id: doc.id, locale: 'zh' })
    expect(vi.seo.metaTitle).toBe('Tiêu đề Google')
    expect(vi.seo.metaDescription).toBe('Mô tả tiếng Việt')
    expect(zh.seo.metaTitle).toBe('谷歌标题')
    expect(zh.seo.metaDescription).toBe('中文描述')

    const { rows } = await payload.db.pool.query(
      'SELECT _locale AS locale, seo_meta_title AS title FROM kiem_thu_trang_locales ORDER BY _locale',
    )
    expect(rows.map((r: { locale: string; title: string }) => [r.locale, r.title])).toEqual([
      ['vi', 'Tiêu đề Google'],
      ['zh', '谷歌标题'],
    ])
  })

  test('ô SEO để trống được lưu trống, không bị điền sẵn từ tiêu đề', async () => {
    const doc = await payload.create({ collection: 'kiem-thu-trang', data: { title: 'Để trống', excerpt: 'Trích' } })
    expect(doc.seo?.metaTitle ?? null).toBeNull()
    expect(doc.seo?.metaDescription ?? null).toBeNull()
  })
})
