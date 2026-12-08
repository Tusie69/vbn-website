import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { isAdmin, isEditorOrAdmin, publishedOnly } from '../../src/access'
import { closeTestPayload, getTestPayload, resetTestData, type TestPayload } from './support/payload'

let payload: TestPayload

beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(async () => {
  await resetTestData(payload)
})
afterAll(closeTestPayload)

/** Tài khoản đầu tiên luôn thành quản trị viên, nên mỗi test có tài khoản nền trước khi dựng editor. */
async function makeUser(role: 'admin' | 'editor', email: string) {
  const { totalDocs } = await payload.count({ collection: 'users' })
  if (totalDocs === 0) await payload.create({ collection: 'users', data: { email: 'nen@kiem-thu.local', password: 'mat-khau-thu-nghiem-1' } })
  return payload.create({ collection: 'users', data: { email, password: 'mat-khau-thu-nghiem-1', role } })
}
async function userAs(role: 'admin' | 'editor'): Promise<Record<string, any>> { // eslint-disable-line @typescript-eslint/no-explicit-any
  return { ...(await makeUser(role, `${role}@kiem-thu.local`)), collection: 'users' }
}
const asUser = (user: unknown) => ({ user, overrideAccess: false as const })

describe('phân quyền hai vai trò', () => {
  test('editor tạo và sửa được nội dung', async () => {
    const editor = await userAs('editor')
    const doc = await payload.create({ collection: 'kiem-thu-bai-viet', data: { title: 'Tin mới' }, ...asUser(editor) })
    const saved = await payload.update({ collection: 'kiem-thu-bai-viet', id: doc.id, data: { title: 'Tin sửa' }, ...asUser(editor) })
    expect(saved.title).toBe('Tin sửa')
  })

  test('editor không sửa được collection users', async () => {
    const editor = await userAs('editor')
    const other = await makeUser('admin', 'khac@kiem-thu.local')
    await expect(
      payload.update({ collection: 'users', id: other.id, data: { email: 'bi-chiem@kiem-thu.local' }, ...asUser(editor) }),
    ).rejects.toThrow()
    await expect(
      payload.create({ collection: 'users', data: { email: 'moi@kiem-thu.local', password: 'x-y-z-123456', role: 'admin' }, ...asUser(editor) }),
    ).rejects.toThrow()
    await expect(payload.delete({ collection: 'users', id: other.id, ...asUser(editor) })).rejects.toThrow()
  })

  test('editor không tự nâng mình lên quản trị viên', async () => {
    const editor = await userAs('editor')
    await payload.update({ collection: 'users', id: editor.id, data: { role: 'admin' }, ...asUser(editor) })
    const after = await payload.findByID({ collection: 'users', id: editor.id })
    expect(after.role).toBe('editor')
  })

  test('editor không đọc được tài khoản của người khác', async () => {
    const editor = await userAs('editor')
    await makeUser('admin', 'khac@kiem-thu.local')
    const { docs } = await payload.find({ collection: 'users', ...asUser(editor) })
    expect(docs.map((d) => d.email)).toEqual([editor.email])
  })

  test('admin tạo, sửa và xóa được tài khoản', async () => {
    const admin = await userAs('admin')
    const created = await payload.create({
      collection: 'users',
      data: { email: 'nhan-vien@kiem-thu.local', password: 'mat-khau-thu-nghiem-1', role: 'editor' },
      ...asUser(admin),
    })
    const saved = await payload.update({ collection: 'users', id: created.id, data: { role: 'admin' }, ...asUser(admin) })
    expect(saved.role).toBe('admin')
    await payload.delete({ collection: 'users', id: created.id, ...asUser(admin) })
  })

  test('tài khoản đầu tiên tự là quản trị viên, các tài khoản sau mặc định là editor', async () => {
    const first = await payload.create({ collection: 'users', data: { email: 'dau@kiem-thu.local', password: 'mat-khau-thu-nghiem-1' } })
    const second = await payload.create({ collection: 'users', data: { email: 'sau@kiem-thu.local', password: 'mat-khau-thu-nghiem-1' } })
    expect(first.role).toBe('admin')
    expect(second.role).toBe('editor')
  })

  test('vai trò ngoài hai giá trị cho phép bị từ chối', async () => {
    await expect(makeUser('admin', 'a@kiem-thu.local')).resolves.toBeTruthy()
    await expect(
      payload.create({ collection: 'users', data: { email: 'b@kiem-thu.local', password: 'mat-khau-thu-nghiem-1', role: 'Admin ' } }),
    ).rejects.toThrow()
  })

  test('editor không đổi được global cấu hình, admin thì được', async () => {
    const editor = await userAs('editor')
    await expect(payload.updateGlobal({ slug: 'kiem-thu-cau-hinh', data: { siteName: 'Hack' }, ...asUser(editor) })).rejects.toThrow()
    const admin = await makeUser('admin', 'qt@kiem-thu.local')
    const saved = await payload.updateGlobal({
      slug: 'kiem-thu-cau-hinh',
      data: { siteName: 'Viện Bác Nhã' },
      ...asUser({ ...admin, collection: 'users' }),
    })
    expect(saved.siteName).toBe('Viện Bác Nhã')
  })
})

describe('khách không đăng nhập', () => {
  test('chỉ đọc được bản đã công bố, bản nháp không lọt ra', async () => {
    await payload.create({ collection: 'kiem-thu-bai-viet', data: { title: 'Công khai', _status: 'published' } })
    const nhap = await payload.create({ collection: 'kiem-thu-bai-viet', data: { title: 'Bí mật', _status: 'draft' } })

    const list = await payload.find({ collection: 'kiem-thu-bai-viet', ...asUser(null) })
    expect(list.docs.map((d) => d.title)).toEqual(['Công khai'])

    const withDraft = await payload.find({ collection: 'kiem-thu-bai-viet', draft: true, ...asUser(null) })
    expect(withDraft.docs.map((d) => d.title)).not.toContain('Bí mật')

    await expect(payload.findByID({ collection: 'kiem-thu-bai-viet', id: nhap.id, ...asUser(null) })).rejects.toThrow()
  })

  test('nhân sự đăng nhập thì đọc được cả bản nháp', async () => {
    await payload.create({ collection: 'kiem-thu-bai-viet', data: { title: 'Bí mật', _status: 'draft' } })
    const editor = await userAs('editor')
    const list = await payload.find({ collection: 'kiem-thu-bai-viet', ...asUser(editor) })
    expect(list.docs.map((d) => d.title)).toEqual(['Bí mật'])
  })

  test('khách không sửa, không xóa được nội dung', async () => {
    const doc = await payload.create({ collection: 'kiem-thu-bai-viet', data: { title: 'Công khai', _status: 'published' } })
    await expect(payload.update({ collection: 'kiem-thu-bai-viet', id: doc.id, data: { title: 'Bị sửa' }, ...asUser(null) })).rejects.toThrow()
    await expect(payload.delete({ collection: 'kiem-thu-bai-viet', id: doc.id, ...asUser(null) })).rejects.toThrow()
  })

  test('khách không đọc được contact-messages dù gửi được', async () => {
    const sent = await payload.create({ collection: 'kiem-thu-lien-he', data: { message: 'Xin chào' }, ...asUser(null) })
    expect(sent.id).toBeDefined()
    await expect(payload.find({ collection: 'kiem-thu-lien-he', ...asUser(null) })).rejects.toThrow()
    await expect(payload.findByID({ collection: 'kiem-thu-lien-he', id: sent.id, ...asUser(null) })).rejects.toThrow()
  })

  test('khách không đọc được danh sách người dùng', async () => {
    await makeUser('admin', 'qt@kiem-thu.local')
    await expect(payload.find({ collection: 'users', ...asUser(null) })).rejects.toThrow()
  })
})

describe('khóa tài khoản khi nhập sai', () => {
  test('đăng nhập sai nhiều lần thì tài khoản bị khóa tạm, kể cả khi sau đó nhập đúng', async () => {
    await makeUser('editor', 'khoa@kiem-thu.local')
    const login = (password: string) => payload.login({ collection: 'users', data: { email: 'khoa@kiem-thu.local', password } })

    await expect(login('mat-khau-thu-nghiem-1')).resolves.toBeTruthy()
    for (let i = 0; i < 5; i++) await expect(login('sai-mat-khau')).rejects.toThrow()
    await expect(login('mat-khau-thu-nghiem-1')).rejects.toThrow(/khóa|lock/i)
  })
})

describe('mở khóa tài khoản', () => {
  async function lockAccount(email: string) {
    for (let i = 0; i < 5; i++) {
      await payload.login({ collection: 'users', data: { email, password: 'sai-mat-khau' } }).catch(() => undefined)
    }
    await expect(payload.login({ collection: 'users', data: { email, password: 'mat-khau-thu-nghiem-1' } })).rejects.toThrow()
  }
  const unlockAs = (user: unknown, email: string) =>
    payload.unlock({ collection: 'users', data: { email } as never, overrideAccess: false, req: { user } as never })

  test('editor không mở khóa được tài khoản khác, admin thì được', async () => {
    const editor = await userAs('editor')
    await lockAccount('nen@kiem-thu.local')

    await expect(unlockAs({ ...editor, collection: 'users' }, 'nen@kiem-thu.local')).rejects.toThrow()
    await expect(
      payload.login({ collection: 'users', data: { email: 'nen@kiem-thu.local', password: 'mat-khau-thu-nghiem-1' } }),
    ).rejects.toThrow()

    const admin = await payload.find({ collection: 'users', where: { email: { equals: 'nen@kiem-thu.local' } } })
    await expect(unlockAs({ ...admin.docs[0], collection: 'users' }, 'nen@kiem-thu.local')).resolves.toBe(true)
    await expect(
      payload.login({ collection: 'users', data: { email: 'nen@kiem-thu.local', password: 'mat-khau-thu-nghiem-1' } }),
    ).resolves.toBeTruthy()
  })
})

describe('hàm access chạy độc lập', () => {
  const req = (user: unknown) => ({ req: { user } }) as never
  test('isAdmin chỉ nhận vai trò admin', () => {
    expect(isAdmin(req({ role: 'admin' }))).toBe(true)
    expect(isAdmin(req({ role: 'editor' }))).toBe(false)
    expect(isAdmin(req(null))).toBe(false)
  })
  test('isEditorOrAdmin nhận hai vai trò, không nhận khách hay vai trò lạ', () => {
    expect(isEditorOrAdmin(req({ role: 'editor' }))).toBe(true)
    expect(isEditorOrAdmin(req({ role: 'admin' }))).toBe(true)
    expect(isEditorOrAdmin(req(null))).toBe(false)
    expect(isEditorOrAdmin(req({ role: 'khach' }))).toBe(false)
  })
  test('publishedOnly trả điều kiện lọc cho khách, true cho nhân sự', () => {
    expect(publishedOnly(req(null))).toEqual({ _status: { equals: 'published' } })
    expect(publishedOnly(req({ role: 'editor' }))).toBe(true)
  })
})
