import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'

const root = process.cwd()
const importMapFile = resolve(root, 'src/app/(payload)/admin/importMap.js')

describe('import map của trang quản trị', () => {
  test('file import map nằm đúng chỗ page.tsx của Next đang import', () => {
    expect(existsSync(importMapFile)).toBe(true)
  })

  test('payload generate:importmap tìm được file dù đường dẫn admin là bí mật trong env', () => {
    const output = execFileSync(process.execPath, [resolve(root, 'node_modules/payload/bin.js'), 'generate:importmap'], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, PAYLOAD_CONFIG_PATH: 'src/payload.config.ts', PAYLOAD_ADMIN_ROUTE: '/quan-tri-thu' },
    })
    expect(output).not.toMatch(/Could not find Payload import map folder/)
    expect(output).toMatch(/import map/i)
  }, 60_000)
})
