import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { middleware } from './middleware'

const rewriteHeader = 'x-middleware-rewrite'

describe('middleware chặn /admin mặc định', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('viết lại sang trang không tồn tại khi đường dẫn admin được cấu hình khác /admin', () => {
    vi.stubEnv('PAYLOAD_ADMIN_ROUTE', '/quan-tri-thu')
    const response = middleware(new NextRequest('http://localhost:3000/admin'))
    expect(response.headers.get(rewriteHeader)).toBe('http://localhost:3000/khong-ton-tai')
  })

  it('cho đi tiếp khi đường dẫn admin được cấu hình đúng là /admin', () => {
    vi.stubEnv('PAYLOAD_ADMIN_ROUTE', '/admin')
    const response = middleware(new NextRequest('http://localhost:3000/admin'))
    expect(response.headers.get(rewriteHeader)).toBeNull()
    expect(response.headers.get('x-middleware-next')).toBe('1')
  })

  it('báo lỗi khi thiếu biến môi trường', () => {
    vi.stubEnv('PAYLOAD_ADMIN_ROUTE', '')
    expect(() => middleware(new NextRequest('http://localhost:3000/admin'))).toThrow(
      'PAYLOAD_ADMIN_ROUTE',
    )
  })
})
