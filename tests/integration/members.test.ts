import type { SanitizedCollectionConfig } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { setRevalidator } from '../../src/hooks/revalidate'
import { shape, shapesOf } from './support/field-shape'
import { pdfFile, pngFile } from './support/files'
import { closeTestPayload, getTestPayload, resetTestData, type TestPayload } from './support/payload'
import { expectOnlyEditorWrites, makeEditor } from './support/writers'

let payload: TestPayload
let requested: string[]
let restore: () => void

beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(async () => {
  await resetTestData(payload)
  requested = []
  restore = setRevalidator((path) => {
    requested.push(path)
  })
})
afterEach(() => restore())
afterAll(closeTestPayload)

type Configs = Record<string, { config: SanitizedCollectionConfig }>
const configOf = (slug: string) => (payload.collections as unknown as Configs)[slug].config
const fieldNamed = (collection: string, name: string) => {
  const found = configOf(collection).flattenedFields.find((f) => f.name === name)
  if (!found) throw new Error(`Không có ô ${name} trong ${collection}`)
  return found
}
const subShapesOf = (collection: string, name: string) =>
  shapesOf({ flattenedFields: (fieldNamed(collection, name) as { flattenedFields: unknown[] }).flattenedFields } as SanitizedCollectionConfig)
const optionsOf = (collection: string, name: string) =>
  (fieldNamed(collection, name) as { options: { label: string; value: string }[] }).options

const createMember = (data: Record<string, unknown> = {}) =>
  payload.create({ collection: 'members', data: { title: 'TS. Thành Viên Kiểm Thử', ...data } })

const WEBSITE = 'https://vi-du-kiem-thu.local'
const createProduct = (data: Record<string, unknown> = {}) =>
  payload.create({ collection: 'products', data: { title: 'Sản phẩm kiểm thử', group: 'dao-tao', website: WEBSITE, ...data } })

describe('collection members', () => {
  test('thành viên có đúng các ô mục 6, đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    // Mục 6: học hàm và tên, ảnh, chức vụ trong Hội đồng, đơn vị công tác, tiểu sử, danh sách công trình, thứ tự hiển thị.
    const spec = {
      title: shape('text', { localized: true, required: true }),
      photo: shape('upload', { relationTo: 'media' }),
      role: shape('text', { localized: true }),
      affiliation: shape('text', { localized: true }),
      bio: shape('richText', { localized: true }),
      works: shape('array'),
      order: shape('number'),
    }
    const structural = { slug: shape('text'), journalArticles: shape('join'), seo: shape('group') }
    expect(shapesOf(configOf('members'))).toEqual({ ...spec, ...structural })
  })

  test('nhãn tiếng Việt đúng tên đặc tả dùng', () => {
    const labels = Object.fromEntries(
      ['title', 'photo', 'role', 'affiliation', 'bio', 'works', 'order'].map((n) => [n, fieldNamed('members', n).label]),
    )
    expect(labels).toEqual({
      title: 'Học hàm và tên',
      photo: 'Ảnh chân dung',
      role: 'Chức vụ trong Hội đồng',
      affiliation: 'Đơn vị công tác',
      bio: 'Tiểu sử',
      works: 'Danh sách công trình',
      order: 'Thứ tự hiển thị',
    })
  })

  test('ảnh chân dung chỉ nhận ảnh loại chân dung', async () => {
    const featured = await payload.create({
      collection: 'media',
      data: { alt: 'Đại diện thử', kind: 'featured' },
      file: await pngFile(1300, 731),
    })
    const portrait = await payload.create({
      collection: 'media',
      data: { alt: 'Chân dung thử', kind: 'portrait' },
      file: await pngFile(700, 700),
    })
    await expect(createMember({ photo: featured.id })).rejects.toThrow()
    const ok = await createMember({ title: 'TS. Ảnh Đúng', photo: portrait.id })
    expect((ok.photo as { id: number }).id).toBe(portrait.id)
  })

  test('danh sách công trình là ô nhập tay, mỗi dòng một tên công trình', async () => {
    expect(subShapesOf('members', 'works')).toEqual({ title: shape('text', { localized: true, required: true }) })
    const doc = await createMember({ works: [{ title: 'Công trình kiểm thử một' }, { title: 'Công trình kiểm thử hai' }] })
    expect(doc.works.map((w: { title: string }) => w.title)).toEqual(['Công trình kiểm thử một', 'Công trình kiểm thử hai'])
  })

  test('danh sách công trình và danh sách bài Tập san là hai ô khác nhau, mô tả nói rõ ô nào nhập tay', () => {
    const works = fieldNamed('members', 'works') as { admin?: { description?: string } }
    const joined = fieldNamed('members', 'journalArticles') as { admin?: { description?: string } }
    expect(works.admin?.description).toContain('nhập tay')
    expect(joined.admin?.description).toContain('không nhập tay')
  })

  test('danh sách bài Tập san đọc qua quan hệ authors.member, không lưu cột riêng', () => {
    const field = fieldNamed('members', 'journalArticles') as { type: string; collection?: string; on?: string }
    expect(field.type).toBe('join')
    expect(field.collection).toBe('journal-articles')
    expect(field.on).toBe('authors.member')
  })

  test('trang thành viên liệt kê bài Tập san của họ qua quan hệ authors.member', async () => {
    const member = await createMember({ title: 'GS. Có Bài', _status: 'published' })
    const other = await createMember({ title: 'TS. Không Bài', _status: 'published' })
    const issue = await payload.create({ collection: 'journal-issues', data: { number: 1, year: 2026, _status: 'published' } })

    await payload.create({
      collection: 'journal-articles',
      data: {
        title: 'Bài của thành viên',
        issue: issue.id,
        abstract: 'Tóm tắt kiểm thử.',
        authors: [{ displayName: 'GS. Khách Mời' }, { displayName: 'GS. Có Bài', member: member.id }],
        _status: 'published',
      },
    })
    await payload.create({
      collection: 'journal-articles',
      data: {
        title: 'Bài của người ngoài',
        issue: issue.id,
        abstract: 'Tóm tắt kiểm thử.',
        authors: [{ displayName: 'GS. Khách Mời' }],
        _status: 'published',
      },
    })

    const withArticles = await payload.findByID({ collection: 'members', id: member.id })
    expect(withArticles.journalArticles.docs.map((d: { title: string }) => d.title)).toEqual(['Bài của thành viên'])

    const without = await payload.findByID({ collection: 'members', id: other.id })
    expect(without.journalArticles.docs).toEqual([])
  })

  test('đọc có kiểm quyền thì khách không thấy bài còn nháp của thành viên, biên tập viên thì thấy', async () => {
    const member = await createMember({ title: 'GS. Có Bài Nháp', _status: 'published' })
    const issue = await payload.create({ collection: 'journal-issues', data: { number: 1, year: 2026, _status: 'published' } })
    await payload.create({
      collection: 'journal-articles',
      data: {
        title: 'Bài chưa công bố',
        issue: issue.id,
        abstract: 'Tóm tắt kiểm thử.',
        authors: [{ displayName: 'GS. Có Bài Nháp', member: member.id }],
        _status: 'draft',
      },
    })

    // Quan hệ joins chỉ lọc theo quyền đọc khi lệnh đọc truyền overrideAccess: false.
    // Trang công khai bắt buộc phải đọc như vậy, nếu không tên và tóm tắt bài chưa công bố sẽ lộ ra.
    const asGuest = await payload.findByID({ collection: 'members', id: member.id, user: undefined, overrideAccess: false })
    expect(asGuest.journalArticles.docs).toEqual([])

    const editor = await makeEditor(payload)
    const asEditor = await payload.findByID({
      collection: 'members',
      id: member.id,
      user: editor,
      overrideAccess: false,
      draft: true,
    })
    expect(asEditor.journalArticles.docs.map((d: { title: string }) => d.title)).toEqual(['Bài chưa công bố'])

    // Đọc ở chế độ mặc định (overrideAccess: true) không lọc gì: đây là lý do trang công khai không được đọc kiểu đó.
    const asDefault = await payload.findByID({ collection: 'members', id: member.id })
    expect(asDefault.journalArticles.docs.map((d: { title: string }) => d.title)).toEqual(['Bài chưa công bố'])
  })

  test('members có thứ tự hiển thị và sắp xếp theo thứ tự đó', async () => {
    expect(configOf('members').defaultSort).toBe('order')
    await createMember({ title: 'TS. Thứ Ba', order: 3, _status: 'published' })
    await createMember({ title: 'TS. Thứ Nhất', order: 1, _status: 'published' })
    await createMember({ title: 'TS. Thứ Hai', order: 2, _status: 'published' })
    // Mô tả của ô nói người chưa đặt số xếp sau, nên kiểm cả trường hợp để trống.
    await createMember({ title: 'TS. Chưa Đặt Số', _status: 'published' })
    const { docs } = await payload.find({ collection: 'members' })
    expect(docs.map((d) => d.title)).toEqual(['TS. Thứ Nhất', 'TS. Thứ Hai', 'TS. Thứ Ba', 'TS. Chưa Đặt Số'])
  })

  test('công bố một thành viên gọi revalidate đường dẫn thành viên và trang Hội đồng', async () => {
    await createMember({ title: 'TS. Công Bố', _status: 'published' })
    // Bảng đường dẫn mục 4: Hội đồng khoa học nằm dưới /gioi-thieu.
    expect([...requested].sort()).toEqual(['/gioi-thieu/hoi-dong-khoa-hoc', '/gioi-thieu/hoi-dong-khoa-hoc/ts-cong-bo'])
  })

  test('khách chỉ đọc được thành viên đã công bố', async () => {
    await createMember({ title: 'TS. Đã Đăng', _status: 'published' })
    await createMember({ title: 'TS. Còn Nháp', _status: 'draft' })
    const { docs } = await payload.find({ collection: 'members', user: undefined, overrideAccess: false })
    expect(docs.map((d) => d.title)).toEqual(['TS. Đã Đăng'])
  })

  test('biên tập viên tạo, sửa và xóa được thành viên; khách không làm được gì', async () => {
    await expectOnlyEditorWrites(payload, {
      collection: 'members',
      data: { title: 'TS. Do Biên Tập Viên' },
      change: { role: 'Thành viên' },
    })
  })
})

describe('collection publications', () => {
  test('ấn phẩm có đúng các ô mục 6, đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    // Mục 6: loại, tên, năm, ảnh bìa, mô tả, file xem trước, nơi mua nếu có.
    const spec = {
      type: shape('select', { required: true }),
      title: shape('text', { localized: true, required: true }),
      year: shape('number'),
      coverImage: shape('upload', { relationTo: 'media' }),
      description: shape('richText', { localized: true }),
      previewFile: shape('upload', { relationTo: 'documents' }),
      purchaseUrl: shape('text'),
    }
    const structural = { slug: shape('text'), seo: shape('group') }
    expect(shapesOf(configOf('publications'))).toEqual({ ...spec, ...structural })
  })

  test('nhãn tiếng Việt đúng tên đặc tả dùng', () => {
    const labels = Object.fromEntries(
      ['type', 'title', 'year', 'coverImage', 'description', 'previewFile', 'purchaseUrl'].map((n) => [
        n,
        fieldNamed('publications', n).label,
      ]),
    )
    expect(labels).toEqual({
      type: 'Loại',
      title: 'Tên',
      year: 'Năm',
      coverImage: 'Ảnh bìa',
      description: 'Mô tả',
      previewFile: 'File xem trước',
      purchaseUrl: 'Nơi mua',
    })
  })

  test('publications có đúng ba loại: sách, kỷ yếu, báo cáo', async () => {
    const options = optionsOf('publications', 'type')
    expect(options.map((o) => o.value)).toEqual(['sach', 'ky-yeu', 'bao-cao'])
    expect(options.map((o) => o.label)).toEqual(['Sách', 'Kỷ yếu', 'Báo cáo'])
    await expect(payload.create({ collection: 'publications', data: { title: 'Ấn phẩm lạ', type: 'tap-chi' } })).rejects.toThrow()
    const ok = await payload.create({ collection: 'publications', data: { title: 'Sách kiểm thử', type: 'sach' } })
    expect(ok.type).toBe('sach')
  })

  test('ấn phẩm không có nơi mua và không có file xem trước vẫn lưu được', async () => {
    const doc = await payload.create({
      collection: 'publications',
      data: { title: 'Báo cáo kiểm thử', type: 'bao-cao', _status: 'published' },
    })
    expect(doc.purchaseUrl ?? null).toBeNull()
    expect(doc.previewFile ?? null).toBeNull()
  })

  test('nơi mua phải là đường dẫn http hoặc https', async () => {
    await expect(
      payload.create({ collection: 'publications', data: { title: 'Sách link xấu', type: 'sach', purchaseUrl: 'javascript:alert(1)' } }),
    ).rejects.toThrow()
    const ok = await payload.create({
      collection: 'publications',
      data: { title: 'Sách link tốt', type: 'sach', purchaseUrl: '  https://vi-du-kiem-thu.local/sach  ' },
    })
    expect(ok.purchaseUrl).toBe('https://vi-du-kiem-thu.local/sach')
  })

  test('ảnh bìa ấn phẩm chỉ nhận ảnh loại bìa ấn phẩm', async () => {
    const featured = await payload.create({
      collection: 'media',
      data: { alt: 'Đại diện thử', kind: 'featured' },
      file: await pngFile(1300, 731),
    })
    await expect(
      payload.create({ collection: 'publications', data: { title: 'Ảnh sai loại', type: 'sach', coverImage: featured.id } }),
    ).rejects.toThrow()
  })

  test('công bố một ấn phẩm gọi revalidate trang danh sách sách, kỷ yếu và báo cáo', async () => {
    await payload.create({
      collection: 'publications',
      data: { title: 'Kỷ yếu công bố', type: 'ky-yeu', _status: 'published' },
    })
    // Bảng đường dẫn mục 4 chỉ có trang danh sách cho ấn phẩm.
    expect(requested).toEqual(['/an-pham/sach-ky-yeu', '/'])
  })

  test('khách chỉ đọc được ấn phẩm đã công bố', async () => {
    await payload.create({ collection: 'publications', data: { title: 'Đã đăng', type: 'sach', _status: 'published' } })
    await payload.create({ collection: 'publications', data: { title: 'Còn nháp', type: 'sach', _status: 'draft' } })
    const { docs } = await payload.find({ collection: 'publications', user: undefined, overrideAccess: false })
    expect(docs.map((d) => d.title)).toEqual(['Đã đăng'])
  })

  test('biên tập viên tạo, sửa và xóa được ấn phẩm; khách không làm được gì', async () => {
    await expectOnlyEditorWrites(payload, {
      collection: 'publications',
      data: { title: 'Sách do biên tập viên', type: 'sach' },
      change: { year: 2026 },
    })
  })
})

describe('collection partners', () => {
  test('đối tác có đúng các ô mục 6, đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    // Mục 6: tên, logo, nhóm, website, thứ tự.
    const spec = {
      title: shape('text', { localized: true, required: true }),
      logo: shape('upload', { relationTo: 'media' }),
      group: shape('select', { required: true }),
      website: shape('text'),
      order: shape('number'),
    }
    expect(shapesOf(configOf('partners'))).toEqual({ ...spec, seo: shape('group') })
  })

  test('nhãn tiếng Việt đúng tên đặc tả dùng', () => {
    const labels = Object.fromEntries(
      ['title', 'logo', 'group', 'website', 'order'].map((n) => [n, fieldNamed('partners', n).label]),
    )
    expect(labels).toEqual({ title: 'Tên', logo: 'Logo', group: 'Nhóm', website: 'Website', order: 'Thứ tự' })
  })

  test('partners chia hai nhóm: trường đại học và cộng đồng chuyên môn', async () => {
    const options = optionsOf('partners', 'group')
    expect(options.map((o) => o.value)).toEqual(['truong-dai-hoc', 'cong-dong-chuyen-mon'])
    expect(options.map((o) => o.label)).toEqual(['Trường đại học', 'Cộng đồng chuyên môn'])
    await expect(payload.create({ collection: 'partners', data: { title: 'Nhóm lạ', group: 'nha-tai-tro' } })).rejects.toThrow()
    const ok = await payload.create({ collection: 'partners', data: { title: 'Đại học Kiểm Thử', group: 'truong-dai-hoc' } })
    expect(ok.group).toBe('truong-dai-hoc')
  })

  test('đối tác không có website vẫn lưu được, nhưng website sai dạng bị từ chối', async () => {
    const doc = await payload.create({
      collection: 'partners',
      data: { title: 'Hội Kiểm Thử', group: 'cong-dong-chuyen-mon', _status: 'published' },
    })
    expect(doc.website ?? null).toBeNull()
    await expect(
      payload.create({ collection: 'partners', data: { title: 'Link xấu', group: 'truong-dai-hoc', website: 'vi-du-kiem-thu.local' } }),
    ).rejects.toThrow()
  })

  test('đối tác sắp xếp theo thứ tự', async () => {
    expect(configOf('partners').defaultSort).toBe('order')
    for (const [title, order] of [
      ['Đối tác Ba', 3],
      ['Đối tác Một', 1],
      ['Đối tác Hai', 2],
    ] as const) {
      await payload.create({ collection: 'partners', data: { title, group: 'truong-dai-hoc', order, _status: 'published' } })
    }
    const { docs } = await payload.find({ collection: 'partners' })
    expect(docs.map((d) => d.title)).toEqual(['Đối tác Một', 'Đối tác Hai', 'Đối tác Ba'])
  })

  test('công bố một đối tác gọi revalidate trang Đối tác', async () => {
    await payload.create({
      collection: 'partners',
      data: { title: 'Đối tác công bố', group: 'truong-dai-hoc', _status: 'published' },
    })
    expect(requested).toEqual(['/gioi-thieu/doi-tac', '/'])
  })

  test('khách chỉ đọc được đối tác đã công bố', async () => {
    await payload.create({ collection: 'partners', data: { title: 'Đã đăng', group: 'truong-dai-hoc', _status: 'published' } })
    await payload.create({ collection: 'partners', data: { title: 'Còn nháp', group: 'truong-dai-hoc', _status: 'draft' } })
    const { docs } = await payload.find({ collection: 'partners', user: undefined, overrideAccess: false })
    expect(docs.map((d) => d.title)).toEqual(['Đã đăng'])
  })

  test('biên tập viên tạo, sửa và xóa được đối tác; khách không làm được gì', async () => {
    await expectOnlyEditorWrites(payload, {
      collection: 'partners',
      data: { title: 'Đối tác do biên tập viên', group: 'truong-dai-hoc' },
      change: { group: 'cong-dong-chuyen-mon' },
    })
  })
})

describe('collection products', () => {
  test('sản phẩm có đúng các ô mục 6, đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    // Mục 6: nhóm, tên, logo, mô tả, địa chỉ web riêng.
    const spec = {
      group: shape('select', { required: true }),
      title: shape('text', { localized: true, required: true }),
      logo: shape('upload', { relationTo: 'media' }),
      description: shape('textarea', { localized: true }),
      website: shape('text', { required: true }),
    }
    expect(shapesOf(configOf('products'))).toEqual({ ...spec, seo: shape('group') })
  })

  test('nhãn tiếng Việt đúng tên đặc tả dùng', () => {
    const labels = Object.fromEntries(
      ['group', 'title', 'logo', 'description', 'website'].map((n) => [n, fieldNamed('products', n).label]),
    )
    expect(labels).toEqual({
      group: 'Nhóm',
      title: 'Tên',
      logo: 'Logo',
      description: 'Mô tả',
      website: 'Địa chỉ web riêng',
    })
  })

  test('products có đúng ba nhóm: đào tạo, xuất bản, hợp tác giáo dục', async () => {
    const options = optionsOf('products', 'group')
    expect(options.map((o) => o.value)).toEqual(['dao-tao', 'xuat-ban', 'hop-tac-giao-duc'])
    expect(options.map((o) => o.label)).toEqual(['Đào tạo', 'Xuất bản', 'Hợp tác giáo dục'])
    await expect(createProduct({ title: 'Nhóm lạ', group: 'tu-van' })).rejects.toThrow()
    await expect(payload.create({ collection: 'products', data: { title: 'Thiếu nhóm', website: WEBSITE } })).rejects.toThrow()
    const ok = await createProduct({ title: 'Nhóm đúng' })
    expect(ok.group).toBe('dao-tao')
  })

  test('products bắt buộc có địa chỉ web riêng của thương hiệu', async () => {
    await expect(payload.create({ collection: 'products', data: { title: 'Thiếu địa chỉ web', group: 'dao-tao' } })).rejects.toThrow()
    await expect(createProduct({ title: 'Địa chỉ web xấu', website: 'khong-phai-url' })).rejects.toThrow()
    const ok = await createProduct({ title: 'Thương hiệu kiểm thử' })
    expect(ok.website).toBe(WEBSITE)
  })

  test('công bố một sản phẩm gọi revalidate trang Sản phẩm', async () => {
    await createProduct({ title: 'Sản phẩm công bố', _status: 'published' })
    expect(requested).toEqual(['/san-pham'])
  })

  test('khách chỉ đọc được sản phẩm đã công bố', async () => {
    await createProduct({ title: 'Đã đăng', _status: 'published' })
    await createProduct({ title: 'Còn nháp', _status: 'draft' })
    const { docs } = await payload.find({ collection: 'products', user: undefined, overrideAccess: false })
    expect(docs.map((d) => d.title)).toEqual(['Đã đăng'])
  })

  test('biên tập viên tạo, sửa và xóa được sản phẩm; khách không làm được gì', async () => {
    await expectOnlyEditorWrites(payload, {
      collection: 'products',
      data: { title: 'Sản phẩm do biên tập viên', group: 'dao-tao', website: WEBSITE },
      change: { group: 'xuat-ban' },
    })
  })
})

describe('collection documents', () => {
  test('tài liệu chỉ nhận tệp PDF', async () => {
    const ok = await payload.create({ collection: 'documents', data: { title: 'Tài liệu kiểm thử' }, file: pdfFile() })
    expect(ok.mimeType).toBe('application/pdf')
    await expect(
      payload.create({ collection: 'documents', data: { title: 'Ảnh giả dạng tài liệu' }, file: await pngFile(600, 800) }),
    ).rejects.toThrow()
  })

  test('ai cũng đọc được tài liệu', async () => {
    await payload.create({ collection: 'documents', data: { title: 'Tài liệu công khai' }, file: pdfFile('cong-khai.pdf') })
    const { docs } = await payload.find({ collection: 'documents', user: undefined, overrideAccess: false })
    expect(docs.map((d) => d.title)).toEqual(['Tài liệu công khai'])
  })

  test('biên tập viên tải lên, sửa và xóa được tài liệu; khách không làm được gì', async () => {
    await expectOnlyEditorWrites(payload, {
      collection: 'documents',
      data: { title: 'Tài liệu do biên tập viên' },
      file: pdfFile('do-bien-tap-vien.pdf'),
      change: { title: 'Tài liệu đã đổi tên' },
    })
  })
})
