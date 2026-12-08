import { expect } from 'vitest'
import type { TestPayload } from './payload'

type AnyDoc = Record<string, unknown>

/**
 * Một tài khoản biên tập viên thật để test phân quyền.
 * Tài khoản đầu tiên của hệ thống luôn thành quản trị viên, nên tạo một tài khoản nền trước.
 */
export async function makeEditor(payload: TestPayload): Promise<AnyDoc> {
  const { totalDocs } = await payload.count({ collection: 'users' })
  if (totalDocs === 0) {
    await payload.create({ collection: 'users', data: { email: 'nen@kiem-thu.local', password: 'mat-khau-thu-nghiem-1' } })
  }
  const created = await payload.create({
    collection: 'users',
    data: { email: 'bien-tap@kiem-thu.local', password: 'mat-khau-thu-nghiem-1', role: 'editor' },
  })
  return { ...created, collection: 'users' }
}

/**
 * Kiểm bộ quyền ghi của một collection nội dung: biên tập viên thật tạo, sửa và xóa được; khách thì không.
 *
 * Cả hai nửa đều chạy với `overrideAccess: false`. Chạy nửa thành công ở chế độ mặc định
 * (`overrideAccess: true`) thì bỏ qua hẳn phần kiểm quyền, nên không chứng minh được isEditorOrAdmin
 * có cho biên tập viên đi qua hay không.
 */
export async function expectOnlyEditorWrites(
  payload: TestPayload,
  args: { collection: string; data: AnyDoc; change: AnyDoc; file?: unknown },
): Promise<void> {
  const { collection, data, change, file } = args
  const editor = await makeEditor(payload)
  const asEditor = { user: editor, overrideAccess: false as const }
  const asGuest = { user: undefined, overrideAccess: false as const }

  await expect(payload.create({ collection, data, file, ...asGuest })).rejects.toThrow()

  const doc = await payload.create({ collection, data, file, ...asEditor })
  expect(doc.id).toBeDefined()

  const saved = await payload.update({ collection, id: doc.id as number, data: change, ...asEditor })
  for (const [key, value] of Object.entries(change)) expect(saved[key]).toEqual(value)

  await expect(payload.update({ collection, id: doc.id as number, data: change, ...asGuest })).rejects.toThrow()
  await expect(payload.delete({ collection, id: doc.id as number, ...asGuest })).rejects.toThrow()

  const deleted = await payload.delete({ collection, id: doc.id as number, ...asEditor })
  expect(deleted.id).toBe(doc.id)
}
