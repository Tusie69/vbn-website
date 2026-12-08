import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getPayload, type CollectionConfig, type Payload } from 'payload'
import { createPayloadConfig } from '../../../src/payload-config-factory'
import { collections, globals } from '../../../src/collections'
import { getTestDatabaseUri } from './env'
import { testArticles, testContacts, testNotes, testPages, testSettings } from './test-collections'

type AnyDoc = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * Payload với create/update gõ lỏng: collection chỉ dành cho test không có trong payload-types.ts,
 * nên kiểu sinh tự động của Payload không áp dụng được ở đây.
 */
export type TestPayload = Omit<Payload, 'create' | 'update' | 'findByID' | 'find' | 'delete' | 'updateGlobal' | 'findGlobal'> & {
  find(args: { collection: string; where?: AnyDoc; draft?: boolean; user?: unknown; overrideAccess?: boolean }): Promise<{ docs: AnyDoc[] }>
  delete(args: { collection: string; id: number | string; user?: unknown; overrideAccess?: boolean }): Promise<AnyDoc>
  findGlobal(args: { slug: string; user?: unknown; overrideAccess?: boolean }): Promise<AnyDoc>
  updateGlobal(args: { slug: string; data: AnyDoc; context?: AnyDoc; user?: unknown; overrideAccess?: boolean }): Promise<AnyDoc>
  create(args: { collection: string; data: AnyDoc; file?: unknown; draft?: boolean; context?: AnyDoc; depth?: number; locale?: string; user?: unknown; overrideAccess?: boolean }): Promise<AnyDoc>
  findByID(args: { collection: string; id: number | string; draft?: boolean; locale?: string; user?: unknown; overrideAccess?: boolean }): Promise<AnyDoc>
  update(args: { collection: string; id: number | string; data: AnyDoc; draft?: boolean; context?: AnyDoc; locale?: string; user?: unknown; overrideAccess?: boolean }): Promise<AnyDoc>
}

let instance: TestPayload | undefined
let uploadDir: string | undefined

function withTempUploadDir(list: CollectionConfig[], dir: string): CollectionConfig[] {
  return list.map((collection) =>
    collection.upload
      ? { ...collection, upload: { ...(collection.upload === true ? {} : collection.upload), staticDir: dir } }
      : collection,
  )
}

/**
 * Payload nối vào database kiểm thử (DATABASE_URI_TEST), không bao giờ vào database dev.
 * Có đủ các collection thật của dự án cùng vài collection chỉ dành cho test.
 * Mỗi file test gọi một lần; kết quả được dùng lại trong cùng file.
 */
export async function getTestPayload(): Promise<TestPayload> {
  if (instance) return instance
  uploadDir = mkdtempSync(join(tmpdir(), 'vbn-test-media-'))
  const config = createPayloadConfig({
    databaseUri: getTestDatabaseUri(),
    collections: [...withTempUploadDir(collections, uploadDir), testPages, testNotes, testArticles, testContacts],
    globals: [...globals, testSettings],
    pushSchema: true,
    autoGenerateTypes: false,
  })
  instance = (await getPayload({ config })) as unknown as TestPayload
  return instance
}

/** Xóa toàn bộ dữ liệu, giữ nguyên schema. Gọi trong beforeEach để mỗi ca test độc lập. */
export async function resetTestData(payload: TestPayload): Promise<void> {
  const { rows } = await payload.db.pool.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT LIKE 'drizzle%'`,
  )
  if (rows.length === 0) return
  const names = rows.map((row) => `"${row.tablename}"`).join(', ')
  await payload.db.pool.query(`TRUNCATE ${names} RESTART IDENTITY CASCADE`)
}

/** Đóng kết nối và xóa thư mục ảnh tạm. Gọi trong afterAll. */
export async function closeTestPayload(): Promise<void> {
  await instance?.db.pool.end()
  instance = undefined
  if (uploadDir) rmSync(uploadDir, { recursive: true, force: true })
  uploadDir = undefined
}

export function getTestUploadDir(): string {
  if (!uploadDir) throw new Error('Gọi getTestPayload() trước')
  return uploadDir
}
