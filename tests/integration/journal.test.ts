import type { SanitizedCollectionConfig } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { setRevalidator } from '../../src/hooks/revalidate'
import { journalArticlePaths } from '../../src/collections/journal-articles'
import { shape, shapesOf } from './support/field-shape'
import { pdfFile, pngFile } from './support/files'
import { closeTestPayload, getTestPayload, resetTestData, type TestPayload } from './support/payload'
import { expectOnlyEditorWrites } from './support/writers'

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
/** Hình dạng các ô con của một ô mảng. */
const subShapesOf = (collection: string, name: string) =>
  shapesOf({ flattenedFields: (fieldNamed(collection, name) as { flattenedFields: unknown[] }).flattenedFields } as SanitizedCollectionConfig)

const createIssue = (data: Record<string, unknown> = {}) =>
  payload.create({ collection: 'journal-issues', data: { number: 1, year: 2026, ...data } })

const createArticle = async (data: Record<string, unknown> = {}) => {
  const issue = data.issue === undefined ? (await createIssue({ number: 9, year: 2026 })).id : data.issue
  return payload.create({
    collection: 'journal-articles',
    data: {
      title: 'Bài kiểm thử',
      abstract: 'Tóm tắt kiểm thử.',
      authors: [{ displayName: 'TS. Người Kiểm Thử' }],
      ...data,
      issue,
    },
  })
}

describe('collection journal-issues', () => {
  test('số Tập san có đúng các ô mục 6, đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    // Mục 6: số, năm, ảnh bìa, lời giới thiệu, ISSN, file PDF toàn số, ba con số nổi bật.
    const spec = {
      number: shape('number', { required: true }),
      year: shape('number', { required: true }),
      coverImage: shape('upload', { relationTo: 'media' }),
      introduction: shape('richText', { localized: true }),
      issn: shape('text'),
      pdf: shape('upload', { relationTo: 'documents' }),
      highlights: shape('array'),
    }
    const structural = { slug: shape('text'), seo: shape('group') }
    expect(shapesOf(configOf('journal-issues'))).toEqual({ ...spec, ...structural })
  })

  test('nhãn tiếng Việt đúng tên đặc tả dùng', () => {
    const labels = Object.fromEntries(
      ['number', 'year', 'coverImage', 'introduction', 'issn', 'pdf', 'highlights'].map((n) => [
        n,
        fieldNamed('journal-issues', n).label,
      ]),
    )
    expect(labels).toEqual({
      number: 'Số',
      year: 'Năm',
      coverImage: 'Ảnh bìa',
      introduction: 'Lời giới thiệu',
      issn: 'ISSN',
      pdf: 'File PDF toàn số',
      highlights: 'Ba con số nổi bật',
    })
  })

  test('số chưa có ISSN vẫn lưu được', async () => {
    const doc = await createIssue({ _status: 'published' })
    expect(doc.issn ?? null).toBeNull()
    expect(doc._status).toBe('published')
  })

  test('ISSN sai dạng bị từ chối, đúng dạng được nhận', async () => {
    await expect(createIssue({ issn: '12345678' })).rejects.toThrow()
    const ok = await createIssue({ number: 2, issn: '1234-567X' })
    expect(ok.issn).toBe('1234-567X')
  })

  test('số và năm bắt buộc', async () => {
    await expect(payload.create({ collection: 'journal-issues', data: { year: 2026 } })).rejects.toThrow()
    await expect(payload.create({ collection: 'journal-issues', data: { number: 3 } })).rejects.toThrow()
  })

  test('đường dẫn sinh từ số và năm, khóa sau lần công bố đầu', async () => {
    const description = (fieldNamed('journal-issues', 'slug').admin as { description?: string }).description
    expect(description).toContain('Tự sinh từ số và năm')

    const doc = await createIssue({ number: 3, year: 2026, _status: 'published' })
    expect(doc.slug).toBe('so-3-2026')
    const after = await payload.update({ collection: 'journal-issues', id: doc.id, data: { slug: 'duong-dan-khac' } })
    expect(after.slug).toBe('so-3-2026')
  })

  test('ba con số nổi bật để trống được, nhận tối đa ba dòng, mỗi dòng có con số và chú thích', async () => {
    const empty = await createIssue({ _status: 'published' })
    expect(empty.highlights ?? []).toEqual([])

    const sub = subShapesOf('journal-issues', 'highlights')
    expect(sub).toEqual({ value: shape('text', { required: true }), label: shape('text', { localized: true, required: true }) })
    expect((fieldNamed('journal-issues', 'highlights') as { maxRows?: number }).maxRows).toBe(3)

    const four = [1, 2, 3, 4].map((n) => ({ value: `0${n}`, label: `Chú thích kiểm thử ${n}` }))
    await expect(createIssue({ number: 4, highlights: four })).rejects.toThrow()

    const ok = await createIssue({ number: 5, highlights: four.slice(0, 3) })
    expect(ok.highlights.map((h: { value: string }) => h.value)).toEqual(['01', '02', '03'])
  })

  test('không có con số nổi bật nào được điền sẵn', () => {
    const field = fieldNamed('journal-issues', 'highlights') as { defaultValue?: unknown }
    expect(field.defaultValue ?? null).toBeNull()
  })

  test('số mới nhất xếp lên đầu', async () => {
    // Payload tự thêm một khóa phụ sau danh sách của mình, nên chỉ kiểm hai khóa đầu.
    expect((configOf('journal-issues').defaultSort as string[]).slice(0, 2)).toEqual(['-year', '-number'])
    await createIssue({ number: 1, year: 2026, _status: 'published' })
    await createIssue({ number: 2, year: 2026, _status: 'published' })
    await createIssue({ number: 1, year: 2027, _status: 'published' })
    const { docs } = await payload.find({ collection: 'journal-issues' })
    expect(docs.map((d) => [d.year, d.number])).toEqual([
      [2027, 1],
      [2026, 2],
      [2026, 1],
    ])
  })

  test('ảnh bìa chỉ nhận ảnh loại bìa ấn phẩm', async () => {
    const featured = await payload.create({
      collection: 'media',
      data: { alt: 'Đại diện thử', kind: 'featured' },
      file: await pngFile(1300, 731),
    })
    const cover = await payload.create({ collection: 'media', data: { alt: 'Bìa thử', kind: 'cover' }, file: await pngFile(600, 800) })
    await expect(createIssue({ number: 6, coverImage: featured.id })).rejects.toThrow()
    const ok = await createIssue({ number: 7, coverImage: cover.id })
    expect((ok.coverImage as { id: number }).id).toBe(cover.id)
  })

  test('file PDF toàn số nhận tệp PDF từ collection tài liệu', async () => {
    const doc = await payload.create({ collection: 'documents', data: { title: 'Toàn số kiểm thử' }, file: pdfFile() })
    const issue = await createIssue({ number: 8, pdf: doc.id })
    expect((issue.pdf as { id: number }).id).toBe(doc.id)
  })

  test('công bố một số gọi revalidate đúng đường dẫn số và trang danh sách', async () => {
    await createIssue({ number: 10, year: 2027, _status: 'published' })
    // Bảng đường dẫn mục 4: danh sách số ở /an-pham/tap-san, một số ở /an-pham/tap-san/<slug>.
    expect([...requested].sort()).toEqual(['/an-pham/tap-san', '/an-pham/tap-san/so-10-2027'])
  })

  test('khách chỉ đọc được số đã công bố', async () => {
    await createIssue({ number: 11, _status: 'published' })
    await createIssue({ number: 12, _status: 'draft' })
    const { docs } = await payload.find({ collection: 'journal-issues', user: undefined, overrideAccess: false })
    expect(docs.map((d) => d.number)).toEqual([11])
  })

  test('biên tập viên tạo, sửa và xóa được số; khách không làm được gì', async () => {
    await expectOnlyEditorWrites(payload, {
      collection: 'journal-issues',
      data: { number: 13, year: 2026 },
      change: { year: 2027 },
    })
  })
})

describe('collection journal-articles', () => {
  test('bài Tập san có đúng các ô mục 6, đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    // Mục 6: thuộc số nào, tên bài, tác giả và đơn vị, tóm tắt, từ khóa, trang bắt đầu và kết thúc, file PDF, liên kết tới thành viên.
    const spec = {
      issue: shape('relationship', { relationTo: 'journal-issues', required: true }),
      title: shape('text', { localized: true, required: true }),
      authors: shape('array', { required: true }),
      abstract: shape('textarea', { localized: true, required: true }),
      keywords: shape('array'),
      pageStart: shape('number'),
      pageEnd: shape('number'),
      pdf: shape('upload', { relationTo: 'documents' }),
      fullText: shape('richText', { localized: true }),
    }
    const structural = { slug: shape('text'), seo: shape('group') }
    expect(shapesOf(configOf('journal-articles'))).toEqual({ ...spec, ...structural })
  })

  test('nhãn tiếng Việt đúng tên đặc tả dùng', () => {
    const labels = Object.fromEntries(
      ['issue', 'title', 'authors', 'abstract', 'keywords', 'pageStart', 'pageEnd', 'pdf'].map((n) => [
        n,
        fieldNamed('journal-articles', n).label,
      ]),
    )
    expect(labels).toEqual({
      issue: 'Thuộc số nào',
      title: 'Tên bài',
      authors: 'Tác giả',
      abstract: 'Tóm tắt',
      keywords: 'Từ khóa',
      pageStart: 'Trang bắt đầu',
      pageEnd: 'Trang kết thúc',
      pdf: 'File PDF',
    })
  })

  test('bài Tập san bắt buộc thuộc về một số', async () => {
    await expect(
      payload.create({
        collection: 'journal-articles',
        data: { title: 'Bài không số', abstract: 'Tóm tắt kiểm thử.', authors: [{ displayName: 'TS. A' }] },
      }),
    ).rejects.toThrow()
    const issue = await createIssue()
    const ok = await createArticle({ issue: issue.id })
    expect((ok.issue as { id: number }).id).toBe(issue.id)
  })

  test('mảng authors giữ đúng thứ tự khi lưu và đọc lại', async () => {
    const names = ['GS. Thứ Nhất', 'TS. Thứ Hai', 'ThS. Thứ Ba']
    const doc = await createArticle({ authors: names.map((displayName) => ({ displayName })) })
    expect(doc.authors.map((a: { displayName: string }) => a.displayName)).toEqual(names)
    const again = await payload.findByID({ collection: 'journal-articles', id: doc.id })
    expect(again.authors.map((a: { displayName: string }) => a.displayName)).toEqual(names)
  })

  test('một dòng author có thể không trỏ tới members, chỉ có tên và đơn vị', async () => {
    expect(subShapesOf('journal-articles', 'authors')).toEqual({
      displayName: shape('text', { localized: true, required: true }),
      affiliation: shape('text', { localized: true }),
      member: shape('relationship', { relationTo: 'members' }),
    })
    const doc = await createArticle({
      authors: [{ displayName: 'GS. Khách Mời', affiliation: 'Đại học Kiểm Thử' }],
    })
    expect(doc.authors[0].member ?? null).toBeNull()
    expect(doc.authors[0].affiliation).toBe('Đại học Kiểm Thử')
  })

  test('một dòng author thiếu tên hiển thị bị từ chối', async () => {
    await expect(createArticle({ authors: [{ affiliation: 'Đại học Kiểm Thử' }] })).rejects.toThrow()
  })

  test('bài phải có ít nhất một tác giả', async () => {
    await expect(createArticle({ authors: [] })).rejects.toThrow()
  })

  test('lưu được bài có bảy tác giả', async () => {
    const names = ['Một', 'Hai', 'Ba', 'Bốn', 'Năm', 'Sáu', 'Bảy'].map((n) => `TS. Tác Giả ${n}`)
    const doc = await createArticle({ title: 'Bài bảy tác giả', authors: names.map((displayName) => ({ displayName })) })
    expect(doc.authors).toHaveLength(7)
    const again = await payload.findByID({ collection: 'journal-articles', id: doc.id })
    expect(again.authors.map((a: { displayName: string }) => a.displayName)).toEqual(names)
  })

  test('trường fullText có trong schema nhưng ẩn khỏi form nhập', () => {
    const field = fieldNamed('journal-articles', 'fullText') as { type: string; admin?: { hidden?: boolean } }
    expect(field.type).toBe('richText')
    expect(field.admin?.hidden).toBe(true)
  })

  test('lưu bài không có PDF vẫn thành công', async () => {
    const doc = await createArticle({ title: 'Bài không PDF', _status: 'published' })
    expect(doc.pdf ?? null).toBeNull()
    expect(doc._status).toBe('published')
  })

  test('tóm tắt bắt buộc khi công bố', async () => {
    const issue = await createIssue()
    await expect(
      payload.create({
        collection: 'journal-articles',
        data: { title: 'Bài thiếu tóm tắt', issue: issue.id, authors: [{ displayName: 'TS. A' }], _status: 'published' },
      }),
    ).rejects.toThrow()
  })

  test('từ khóa lưu thành danh sách theo thứ tự', async () => {
    expect(subShapesOf('journal-articles', 'keywords')).toEqual({ keyword: shape('text', { localized: true, required: true }) })
    const doc = await createArticle({ keywords: [{ keyword: 'từ khóa thử một' }, { keyword: 'từ khóa thử hai' }] })
    expect(doc.keywords.map((k: { keyword: string }) => k.keyword)).toEqual(['từ khóa thử một', 'từ khóa thử hai'])
  })

  test('trang kết thúc không được nhỏ hơn trang bắt đầu', async () => {
    await expect(createArticle({ pageStart: 20, pageEnd: 11 })).rejects.toThrow()
    const ok = await createArticle({ title: 'Bài đúng số trang', pageStart: 11, pageEnd: 20 })
    expect([ok.pageStart, ok.pageEnd]).toEqual([11, 20])
    await expect(payload.update({ collection: 'journal-articles', id: ok.id, data: { pageEnd: 3 } })).rejects.toThrow()
  })

  test('sửa trang bắt đầu lên quá trang kết thúc đã lưu thì bị từ chối', async () => {
    const doc = await createArticle({ title: 'Bài sửa số trang', pageStart: 11, pageEnd: 20, _status: 'published' })
    // Payload điền giá trị đã lưu vào những ô không gửi lên trước khi validate, nên validator của
    // trang kết thúc vẫn chạy với 20 và so với trang bắt đầu mới là 100.
    await expect(
      payload.update({ collection: 'journal-articles', id: doc.id, data: { pageStart: 100 } }),
    ).rejects.toThrow(/Trang kết thúc/)
    const again = await payload.findByID({ collection: 'journal-articles', id: doc.id })
    expect([again.pageStart, again.pageEnd]).toEqual([11, 20])
  })

  test('số trang phải lớn hơn 0', async () => {
    await expect(createArticle({ pageStart: 0 })).rejects.toThrow()
    await expect(createArticle({ pageEnd: -2 })).rejects.toThrow()
  })

  test('công bố một bài gọi revalidate đường dẫn bài, trang số và trang danh sách', async () => {
    const issue = await createIssue({ number: 21, year: 2027 })
    requested.length = 0
    await createArticle({ title: 'Bài công bố', issue: issue.id, _status: 'published' })
    // Bảng đường dẫn mục 4: trang bài nằm dưới đường dẫn của số, không phải một nhánh /bai riêng.
    expect([...requested].sort()).toEqual([
      '/an-pham/tap-san',
      '/an-pham/tap-san/so-21-2027',
      '/an-pham/tap-san/so-21-2027/bai-cong-bo',
    ])
  })

  test('công bố một bài cũng làm mới trang của từng thành viên đứng tên', async () => {
    const issue = await createIssue({ number: 23, year: 2027 })
    const mot = await payload.create({ collection: 'members', data: { title: 'GS. Tác Giả Một', _status: 'published' } })
    const hai = await payload.create({ collection: 'members', data: { title: 'TS. Tác Giả Hai', _status: 'published' } })
    requested.length = 0
    await createArticle({
      title: 'Bài hai thành viên',
      issue: issue.id,
      _status: 'published',
      authors: [
        { displayName: 'GS. Tác Giả Một', member: mot.id },
        { displayName: 'GS. Khách Mời' },
        { displayName: 'TS. Tác Giả Hai', member: hai.id },
      ],
    })
    expect([...requested].sort()).toEqual([
      '/an-pham/tap-san',
      '/an-pham/tap-san/so-23-2027',
      '/an-pham/tap-san/so-23-2027/bai-hai-thanh-vien',
      '/gioi-thieu/hoi-dong-khoa-hoc/gs-tac-gia-mot',
      '/gioi-thieu/hoi-dong-khoa-hoc/ts-tac-gia-hai',
    ])
  })

  test('bỏ một thành viên khỏi danh sách tác giả thì làm mới cả trang người bị bỏ', async () => {
    const issue = await createIssue({ number: 24, year: 2027 })
    const cu = await payload.create({ collection: 'members', data: { title: 'GS. Bị Bỏ Tên', _status: 'published' } })
    const moi = await payload.create({ collection: 'members', data: { title: 'TS. Thêm Tên', _status: 'published' } })
    const doc = await createArticle({
      title: 'Bài đổi tác giả',
      issue: issue.id,
      _status: 'published',
      authors: [{ displayName: 'GS. Bị Bỏ Tên', member: cu.id }],
    })
    requested.length = 0
    await payload.update({
      collection: 'journal-articles',
      id: doc.id,
      data: { authors: [{ displayName: 'TS. Thêm Tên', member: moi.id }] },
    })
    // Trang của người bị bỏ tên phải bỏ bài này, nên cũng phải được làm mới.
    expect(requested).toContain('/gioi-thieu/hoi-dong-khoa-hoc/gs-bi-bo-ten')
    expect(requested).toContain('/gioi-thieu/hoi-dong-khoa-hoc/ts-them-ten')
  })

  test('gỡ một bài về bản nháp cũng làm mới trang thành viên đứng tên', async () => {
    const issue = await createIssue({ number: 25, year: 2027 })
    const member = await payload.create({ collection: 'members', data: { title: 'GS. Gỡ Bài', _status: 'published' } })
    const doc = await createArticle({
      title: 'Bài sắp gỡ',
      issue: issue.id,
      _status: 'published',
      authors: [{ displayName: 'GS. Gỡ Bài', member: member.id }],
    })
    requested.length = 0
    await payload.update({ collection: 'journal-articles', id: doc.id, data: { _status: 'draft' } })
    expect(requested).toContain('/gioi-thieu/hoi-dong-khoa-hoc/gs-go-bai')
  })

  test('lưu bài ở độ sâu 0, khi ô số chỉ là id, vẫn làm mới đúng ba đường dẫn', async () => {
    const issue = await createIssue({ number: 22, year: 2027 })
    requested.length = 0
    await payload.create({
      collection: 'journal-articles',
      depth: 0,
      data: {
        title: 'Bài lưu nông',
        issue: issue.id,
        abstract: 'Tóm tắt kiểm thử.',
        authors: [{ displayName: 'TS. Người Kiểm Thử' }],
        _status: 'published',
      },
    })
    expect([...requested].sort()).toEqual([
      '/an-pham/tap-san',
      '/an-pham/tap-san/so-22-2027',
      '/an-pham/tap-san/so-22-2027/bai-luu-nong',
    ])
  })

  test('không tra được số thì chỉ làm mới trang danh sách, không báo lỗi', async () => {
    const req = { payload } as unknown as Parameters<typeof journalArticlePaths>[1]
    expect(await journalArticlePaths({ slug: 'bai-khong-so' }, req)).toEqual(['/an-pham/tap-san'])
    expect(await journalArticlePaths({ slug: 'bai-khong-so', issue: null }, req)).toEqual(['/an-pham/tap-san'])
    expect(await journalArticlePaths({ slug: 'bai-khong-so', issue: 999_999 }, req)).toEqual(['/an-pham/tap-san'])
    expect(await journalArticlePaths({ issue: { slug: 'so-1-2026' } }, req)).toEqual(['/an-pham/tap-san/so-1-2026', '/an-pham/tap-san'])
    expect(await journalArticlePaths(undefined, req)).toEqual(['/an-pham/tap-san'])
  })

  test('khách chỉ đọc được bài đã công bố', async () => {
    const issue = await createIssue()
    await createArticle({ title: 'Bài đã đăng', issue: issue.id, _status: 'published' })
    await createArticle({ title: 'Bài còn nháp', issue: issue.id, _status: 'draft' })
    const { docs } = await payload.find({ collection: 'journal-articles', user: undefined, overrideAccess: false })
    expect(docs.map((d) => d.title)).toEqual(['Bài đã đăng'])
  })

  test('biên tập viên tạo, sửa và xóa được bài; khách không làm được gì', async () => {
    const issue = await createIssue()
    await expectOnlyEditorWrites(payload, {
      collection: 'journal-articles',
      data: {
        title: 'Bài do biên tập viên',
        issue: issue.id,
        abstract: 'Tóm tắt kiểm thử.',
        authors: [{ displayName: 'TS. Người Kiểm Thử' }],
      },
      change: { abstract: 'Tóm tắt kiểm thử đã sửa.' },
    })
  })
})
