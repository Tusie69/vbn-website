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

describe('seoField và fillSeoDefaults', () => {
  test('ô SEO để trống thì lấy từ tiêu đề và trích dẫn', async () => {
    const doc = await payload.create({
      collection: 'kiem-thu-trang',
      data: { title: 'Nghiên cứu Bát-nhã', excerpt: 'Tóm tắt ngắn về bài viết.' },
    })
    expect(doc.seo?.metaTitle).toBe('Nghiên cứu Bát-nhã')
    expect(doc.seo?.metaDescription).toBe('Tóm tắt ngắn về bài viết.')
  })

  test('giá trị người đăng đã nhập được giữ nguyên', async () => {
    const doc = await payload.create({
      collection: 'kiem-thu-trang',
      data: {
        title: 'Tiêu đề',
        excerpt: 'Trích dẫn',
        seo: { metaTitle: 'Tiêu đề riêng cho Google', metaDescription: 'Mô tả riêng' },
      },
    })
    expect(doc.seo?.metaTitle).toBe('Tiêu đề riêng cho Google')
    expect(doc.seo?.metaDescription).toBe('Mô tả riêng')
  })

  test('không có trích dẫn thì để trống mô tả, không ghi chữ undefined', async () => {
    const doc = await payload.create({ collection: 'kiem-thu-trang', data: { title: 'Không trích dẫn' } })
    expect(doc.seo?.metaTitle).toBe('Không trích dẫn')
    expect(doc.seo?.metaDescription ?? '').toBe('')
  })

  test('giá trị tự lấy được cắt theo giới hạn của ô', async () => {
    const doc = await payload.create({
      collection: 'kiem-thu-trang',
      data: { title: 'T'.repeat(200), excerpt: 'M'.repeat(500) },
    })
    expect(doc.seo?.metaTitle?.length).toBeLessThanOrEqual(70)
    expect(doc.seo?.metaDescription?.length).toBeLessThanOrEqual(160)
  })
})
