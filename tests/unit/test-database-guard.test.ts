import { afterEach, describe, expect, test, vi } from 'vitest'
import { adminDatabaseUri, getTestDatabaseUri } from '../integration/support/env'

describe('chốt chặn database kiểm thử', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test('từ chối database không kết thúc bằng _test', () => {
    vi.stubEnv('DATABASE_URI', 'postgres://u:p@127.0.0.1:5432/vbn')
    vi.stubEnv('DATABASE_URI_TEST', 'postgres://u:p@127.0.0.1:5432/vbn')
    expect(() => getTestDatabaseUri()).toThrow(/_test/)
  })

  test('từ chối khi trùng tên với database dev', () => {
    vi.stubEnv('DATABASE_URI', 'postgres://u:p@127.0.0.1:5432/vbn_test')
    vi.stubEnv('DATABASE_URI_TEST', 'postgres://u:p@127.0.0.1:5432/vbn_test')
    expect(() => getTestDatabaseUri()).toThrow(/trùng/)
  })

  test('chấp nhận database vbn_test tách biệt với database dev', () => {
    vi.stubEnv('DATABASE_URI', 'postgres://u:p@127.0.0.1:5432/vbn')
    vi.stubEnv('DATABASE_URI_TEST', 'postgres://u:p@127.0.0.1:5432/vbn_test')
    expect(getTestDatabaseUri()).toContain('/vbn_test')
  })

  test('kết nối quản trị để tạo database trỏ vào database postgres, không phải database dev', () => {
    const { uri, name } = adminDatabaseUri('postgres://u:p@127.0.0.1:5432/vbn_test')
    expect(name).toBe('vbn_test')
    expect(new URL(uri).pathname).toBe('/postgres')
  })
})
