import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { createPayloadConfig } from '../../src/payload-config-factory'

const root = process.cwd()
const adminDir = resolve(root, 'src/app/(payload)/admin')

describe('import map của trang quản trị', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test('Payload được chỉ rõ file import map, không suy ra từ đường dẫn admin bí mật', async () => {
    vi.stubEnv('PAYLOAD_SECRET', 'khoa-thu')
    vi.stubEnv('PAYLOAD_ADMIN_ROUTE', '/quan-tri-thu')
    const config = await createPayloadConfig({ databaseUri: 'postgres://u:p@127.0.0.1:5432/x' })
    expect(config.admin.importMap.importMapFile).toBe(resolve(adminDir, 'importMap.js'))
    expect(config.admin.importMap.baseDir).toBe(resolve(root, 'src'))
    expect(existsSync(config.admin.importMap.importMapFile as string)).toBe(true)
  })

  test('page.tsx của Next import đúng file đó', () => {
    const page = readFileSync(resolve(adminDir, '[[...segments]]/page.tsx'), 'utf8')
    expect(page).toContain("from '../importMap'")
  })
})
