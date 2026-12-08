import type { SanitizedCollectionConfig } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { contentBlocks } from '../../src/fields/content-blocks'
import { setRevalidator } from '../../src/hooks/revalidate'
import { shape, shapesOf } from './support/field-shape'
import { pngFile } from './support/files'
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

const SIX_SLUGS = ['paragraph', 'image', 'list', 'table', 'quote', 'buttons']
const SIX_LABELS = ['Đoạn văn', 'Ảnh kèm chú thích', 'Danh sách', 'Bảng', 'Khối trích dẫn', 'Khối nút']

const richText = (text: string) => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr' as const,
    children: [
      {
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: 'ltr' as const,
        children: [{ type: 'text', detail: 0, format: 0, mode: 'normal', style: '', text, version: 1 }],
      },
    ],
  },
})

const portraitImage = async () =>
  payload.create({ collection: 'media', data: { alt: 'Ảnh kiểm thử', kind: 'portrait' }, file: await pngFile(700, 700) })

const createPage = (data: Record<string, unknown> = {}) =>
  payload.create({ collection: 'pages', data: { title: 'Trang kiểm thử', ...data } })

describe('bộ block nội dung', () => {
  test('contentBlocks trả đúng sáu loại block với nhãn tiếng Việt đặc tả dùng', () => {
    const blocks = contentBlocks()
    expect(blocks.map((b) => b.slug)).toEqual(SIX_SLUGS)
    expect(blocks.map((b) => b.labels?.singular)).toEqual(SIX_LABELS)
  })

  test('ô nội dung của pages dùng đúng bộ sáu block đó', () => {
    const field = fieldNamed('pages', 'content') as { type: string; blocks: { slug: string }[] }
    expect(field.type).toBe('blocks')
    expect(field.blocks.map((b) => b.slug)).toEqual(SIX_SLUGS)
  })
})

describe('collection pages', () => {
  test('trang tĩnh có đúng các ô mục 6, đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    // Mục 6: tiêu đề, ảnh bìa, nội dung.
    const spec = {
      title: shape('text', { localized: true, required: true }),
      coverImage: shape('upload', { relationTo: 'media' }),
      content: shape('blocks', { localized: true }),
    }
    const structural = { slug: shape('text'), seo: shape('group') }
    expect(shapesOf(configOf('pages'))).toEqual({ ...spec, ...structural })
  })

  test('nhãn tiếng Việt đúng tên đặc tả dùng', () => {
    const labels = Object.fromEntries(['title', 'coverImage', 'content'].map((n) => [n, fieldNamed('pages', n).label]))
    expect(labels).toEqual({ title: 'Tiêu đề', coverImage: 'Ảnh bìa', content: 'Nội dung' })
  })

  test('pages chỉ nhận sáu loại block, block lạ bị từ chối', async () => {
    const image = await portraitImage()
    const content = [
      { blockType: 'paragraph', text: richText('Đoạn văn kiểm thử.') },
      { blockType: 'image', image: image.id, caption: 'Chú thích kiểm thử' },
      { blockType: 'list', items: [{ text: 'Mục kiểm thử một' }, { text: 'Mục kiểm thử hai' }] },
      {
        blockType: 'table',
        rows: [{ cells: [{ value: 'Cột một' }, { value: 'Cột hai' }] }, { cells: [{ value: 'Ô một' }, { value: 'Ô hai' }] }],
      },
      { blockType: 'quote', text: 'Câu trích dẫn kiểm thử.', attribution: 'Người kiểm thử' },
      { blockType: 'buttons', buttons: [{ label: 'Nút kiểm thử', url: 'https://vi-du-kiem-thu.local' }] },
    ]
    const doc = await createPage({ title: 'Trang đủ sáu block', content })
    expect(doc.content.map((b: { blockType: string }) => b.blockType)).toEqual(SIX_SLUGS)

    await expect(
      createPage({ title: 'Trang block lạ', content: [{ blockType: 'video', url: 'https://vi-du-kiem-thu.local' }] }),
    ).rejects.toThrow()
    await expect(
      createPage({
        title: 'Trang block lạ lẫn vào giữa',
        content: [content[0], { blockType: 'accordion' }],
      }),
    ).rejects.toThrow()
  })

  test('block đoạn văn bắt buộc có nội dung, block nút bắt buộc nhãn và đường dẫn http', async () => {
    await expect(createPage({ title: 'Đoạn văn rỗng', content: [{ blockType: 'paragraph' }] })).rejects.toThrow()
    await expect(
      createPage({ title: 'Nút thiếu nhãn', content: [{ blockType: 'buttons', buttons: [{ url: 'https://vi-du-kiem-thu.local' }] }] }),
    ).rejects.toThrow()
    await expect(
      createPage({ title: 'Nút link xấu', content: [{ blockType: 'buttons', buttons: [{ label: 'Bấm', url: 'javascript:alert(1)' }] }] }),
    ).rejects.toThrow()
  })

  test('khối danh sách, bảng và nút không được để rỗng', async () => {
    await expect(createPage({ title: 'Danh sách rỗng', content: [{ blockType: 'list' }] })).rejects.toThrow()
    await expect(createPage({ title: 'Bảng rỗng', content: [{ blockType: 'table' }] })).rejects.toThrow()
    await expect(createPage({ title: 'Bảng dòng rỗng', content: [{ blockType: 'table', rows: [{}] }] })).rejects.toThrow()
    await expect(createPage({ title: 'Nút rỗng', content: [{ blockType: 'buttons' }] })).rejects.toThrow()
  })

  test('trang tĩnh chưa có nội dung vẫn lưu được', async () => {
    const doc = await createPage({ title: 'Trang rỗng', _status: 'published' })
    expect(doc.content ?? []).toEqual([])
  })

  test('trang tĩnh chưa làm mới trang nào, vì đường dẫn công khai do Task 11 chốt', async () => {
    // Năm trang tĩnh của đặc tả nằm ở các đường dẫn lồng nhau (/gioi-thieu/..., /an-pham/gui-bai,
    // /lien-he/...), nên `/<slug>` sai với cả năm. Làm mới sai đường dẫn tệ hơn không làm mới:
    // trang thật vẫn trả bản cũ mà không ai thấy gì bất thường.
    await createPage({ title: 'Thư ngỏ kiểm thử', _status: 'published' })
    expect(requested).toEqual([])
    expect(configOf('pages').hooks.afterChange ?? []).toEqual([])
  })

  test('khách chỉ đọc được trang đã công bố', async () => {
    await createPage({ title: 'Đã đăng', _status: 'published' })
    await createPage({ title: 'Còn nháp', _status: 'draft' })
    const { docs } = await payload.find({ collection: 'pages', user: undefined, overrideAccess: false })
    expect(docs.map((d) => d.title)).toEqual(['Đã đăng'])
  })

  test('biên tập viên tạo, sửa và xóa được trang; khách không làm được gì', async () => {
    await expectOnlyEditorWrites(payload, {
      collection: 'pages',
      data: { title: 'Trang do biên tập viên' },
      change: { title: 'Trang đã đổi tên' },
    })
  })
})
