import { describe, expect, test } from 'vitest'
import { resolveSeo } from '../../src/lib/seo-defaults'

describe('resolveSeo', () => {
  test('ô SEO để trống thì lấy từ tiêu đề và trích dẫn', () => {
    const seo = resolveSeo({ title: 'Nghiên cứu Bát-nhã', excerpt: 'Tóm tắt ngắn.', seo: { metaTitle: '', metaDescription: null } })
    expect(seo.title).toBe('Nghiên cứu Bát-nhã')
    expect(seo.description).toBe('Tóm tắt ngắn.')
  })

  test('giá trị người đăng nhập được ưu tiên', () => {
    const seo = resolveSeo({ title: 'T', excerpt: 'E', seo: { metaTitle: 'Riêng', metaDescription: 'Mô tả riêng' } })
    expect(seo.title).toBe('Riêng')
    expect(seo.description).toBe('Mô tả riêng')
  })

  test('đổi tiêu đề thì giá trị suy ra đổi theo', () => {
    expect(resolveSeo({ title: 'Cũ' }).title).toBe('Cũ')
    expect(resolveSeo({ title: 'Mới' }).title).toBe('Mới')
  })

  test('thiếu cả hai nguồn cho chuỗi rỗng, không phải undefined', () => {
    const seo = resolveSeo({})
    expect(seo).toEqual({ title: '', description: '', ogImage: undefined })
  })

  test('cắt theo giới hạn của ô', () => {
    const seo = resolveSeo({ title: 'T'.repeat(200), excerpt: 'M'.repeat(500) })
    expect(seo.title).toHaveLength(70)
    expect(seo.description).toHaveLength(160)
  })

  test('chuyển ảnh chia sẻ đi tiếp', () => {
    expect(resolveSeo({ seo: { ogImage: 7 } }).ogImage).toBe(7)
  })
})
