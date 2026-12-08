import type { SanitizedCollectionConfig, SanitizedGlobalConfig } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { setRevalidator } from '../../src/hooks/revalidate'
import { shape, shapesOf } from './support/field-shape'
import { closeTestPayload, getTestPayload, resetTestData, type TestPayload } from './support/payload'
import { makeEditor } from './support/writers'

let payload: TestPayload
let requested: Array<[string, string | undefined]>
let restore: () => void

beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(async () => {
  await resetTestData(payload)
  requested = []
  restore = setRevalidator((path, type) => {
    requested.push([path, type])
  })
})
afterEach(() => restore())
afterAll(closeTestPayload)

const globalConfig = (slug: string): SanitizedGlobalConfig => {
  const found = payload.config.globals.find((g) => g.slug === slug)
  if (!found) throw new Error(`Không có global ${slug}`)
  return found
}
type AnyField = { name?: string; type: string; label?: unknown; flattenedFields?: AnyField[]; filterOptions?: unknown; admin?: { description?: string } }
const topFields = (slug: string) => globalConfig(slug).flattenedFields as unknown as AnyField[]
const asConfig = (fields: AnyField[]) => ({ flattenedFields: fields }) as unknown as SanitizedCollectionConfig
const sectionOf = (name: string): AnyField => {
  const found = topFields('home').find((f) => f.name === name)
  if (!found) throw new Error(`Không có nhóm ${name}`)
  return found
}
const sectionShapes = (name: string) => shapesOf(asConfig(sectionOf(name).flattenedFields!))
const rowShapes = (section: string, array: string) => {
  const arr = sectionOf(section).flattenedFields!.find((f) => f.name === array)!
  return shapesOf(asConfig(arr.flattenedFields!))
}

/** Thứ tự cố định của mười section theo mục 4 đặc tả, kèm tên đặc tả dùng cho nhãn. */
const SECTIONS = [
  ['banner', 'Banner'],
  ['about', 'Về Viện Bác Nhã'],
  ['activities', 'Lĩnh vực hoạt động'],
  ['achievements', 'Thành tựu nổi bật'],
  ['products', 'Sản phẩm học thuật'],
  ['publications', 'Ấn phẩm mới'],
  ['news', 'Tin tức'],
  ['partners', 'Kết nối chuyên môn'],
  ['gallery', 'Thư viện'],
  ['newsletter', 'Đăng ký nhận bản tin'],
] as const

const loc = (type: string) => shape(type, { localized: true })
const enabled = shape('checkbox')
const common = { enabled, heading: loc('text'), intro: loc('textarea') }
const withCta = { ...common, ctaLabel: loc('text') }

describe('global home', () => {
  test('có đúng mười nhóm section, đúng thứ tự trong đặc tả, rồi tới SEO', () => {
    expect(topFields('home').map((f) => f.name).filter((n) => n !== 'createdAt' && n !== 'updatedAt')).toEqual([...SECTIONS.map(([name]) => name), 'seo'])
  })

  test('nhãn mỗi nhóm đúng tên section trong đặc tả', () => {
    expect(SECTIONS.map(([name]) => sectionOf(name).label)).toEqual(SECTIONS.map(([, label]) => label))
  })

  test('mỗi nhóm có công tắc enabled, mặc định bật', async () => {
    for (const [name] of SECTIONS) expect(sectionShapes(name).enabled).toEqual(enabled)
    const home = await payload.findGlobal({ slug: 'home' })
    for (const [name] of SECTIONS) expect(home[name].enabled).toBe(true)
  })

  test('ô của từng nhóm đúng kiểu, localized và bắt buộc, không có ô nào ngoài danh sách', () => {
    expect({
      banner: sectionShapes('banner'),
      about: sectionShapes('about'),
      activities: sectionShapes('activities'),
      achievements: sectionShapes('achievements'),
      products: sectionShapes('products'),
      publications: sectionShapes('publications'),
      news: sectionShapes('news'),
      partners: sectionShapes('partners'),
      gallery: sectionShapes('gallery'),
      newsletter: sectionShapes('newsletter'),
    }).toEqual({
      banner: {
        enabled,
        heading: loc('text'),
        slogan: loc('text'),
        intro: loc('textarea'),
        image: shape('upload', { relationTo: 'media' }),
        ctaLabel: loc('text'),
        secondaryCtaLabel: loc('text'),
      },
      about: { ...withCta, values: shape('array') },
      activities: { ...common, items: shape('array') },
      achievements: withCta,
      products: common,
      publications: withCta,
      news: { ...withCta, featuredPost: shape('relationship', { relationTo: 'posts' }) },
      partners: withCta,
      gallery: withCta,
      newsletter: { ...withCta, consentLabel: loc('textarea'), thankYouMessage: loc('textarea') },
    })
  })

  test('ba giá trị cốt lõi và sáu lĩnh vực là mảng có giới hạn số dòng, ô con đúng hình dạng', () => {
    expect(rowShapes('about', 'values')).toEqual({
      icon: shape('upload', { relationTo: 'media' }),
      title: shape('text', { localized: true, required: true }),
      description: loc('textarea'),
    })
    expect(rowShapes('activities', 'items')).toEqual({
      title: shape('text', { localized: true, required: true }),
      description: loc('textarea'),
    })
    const max = (section: string, array: string) =>
      (sectionOf(section).flattenedFields!.find((f) => f.name === array) as unknown as { maxRows?: number }).maxRows
    expect(max('about', 'values')).toBe(3)
    expect(max('activities', 'items')).toBe(6)
  })

  test('không có ô nào cho phép đổi thứ tự section, không dùng blocks', () => {
    const names: string[] = []
    const types: string[] = []
    const walk = (fields: AnyField[]) => {
      for (const f of fields) {
        if (f.name) names.push(f.name)
        types.push(f.type)
        if (f.flattenedFields) walk(f.flattenedFields)
      }
    }
    walk(topFields('home'))
    expect(names.filter((n) => /order|sort|position/i.test(n))).toEqual([])
    expect(types).not.toContain('blocks')
  })

  test('ô ảnh chỉ nhận ảnh loại Ảnh đại diện và mô tả nói đúng điều đó', () => {
    const image = sectionOf('banner').flattenedFields!.find((f) => f.name === 'image')!
    expect(image.filterOptions).toEqual({ kind: { equals: 'featured' } })
    expect(image.admin?.description).toContain('Ảnh đại diện')
  })

  test('biểu tượng giá trị cốt lõi nhận mọi loại ảnh, mô tả không nhận là lọc theo loại', () => {
    const icon = sectionOf('about').flattenedFields!.find((f) => f.name === 'values')!.flattenedFields!.find((f) => f.name === 'icon')!
    expect(icon.filterOptions).toBeUndefined()
    expect(icon.admin?.description).toContain('mọi loại ảnh')
  })

  test('section tin tức chọn được một bài nổi bật và chỉ chọn được bài đã công bố', async () => {
    const post = await payload.create({
      collection: 'posts',
      data: { title: 'Bài kiểm thử nổi bật', category: 'tin-tuc-chung', _status: 'published' },
    })
    const saved = await payload.updateGlobal({ slug: 'home', data: { news: { featuredPost: post.id } } })
    const news = (saved.news as { featuredPost: number | { id: number } }).featuredPost
    expect(typeof news === 'object' ? news.id : news).toBe(post.id)
    const draft = await payload.create({
      collection: 'posts',
      data: { title: 'Bài nháp kiểm thử', category: 'tin-tuc-chung', _status: 'draft' },
      draft: true,
    })
    await expect(payload.updateGlobal({ slug: 'home', data: { news: { featuredPost: draft.id } } })).rejects.toThrow()
    const picker = sectionOf('news').flattenedFields!.find((f) => f.name === 'featuredPost')!
    expect(picker.filterOptions).toEqual({ _status: { equals: 'published' } })
  })

  test('editor sửa được chữ trong home, nhóm này giữ nguyên khi nhóm khác đổi', async () => {
    const editor = await makeEditor(payload)
    const asEditor = { user: editor, overrideAccess: false as const }
    await payload.updateGlobal({ slug: 'home', data: { about: { heading: 'Tiêu đề kiểm thử A' } }, ...asEditor })
    const saved = await payload.updateGlobal({ slug: 'home', data: { news: { heading: 'Tiêu đề kiểm thử B', enabled: false } }, ...asEditor })
    expect((saved.news as Record<string, unknown>).heading).toBe('Tiêu đề kiểm thử B')
    expect((saved.news as Record<string, unknown>).enabled).toBe(false)
    expect((saved.about as Record<string, unknown>).heading).toBe('Tiêu đề kiểm thử A')
  })

  test('khách đọc được home nhưng không sửa được', async () => {
    const asGuest = { user: undefined, overrideAccess: false as const }
    const home = await payload.findGlobal({ slug: 'home', ...asGuest })
    expect(home.banner).toBeDefined()
    await expect(payload.updateGlobal({ slug: 'home', data: { about: { heading: 'Khách sửa' } }, ...asGuest })).rejects.toThrow()
  })

  test('lưu home làm mới trang chủ, và bỏ qua khi context tắt làm mới', async () => {
    await payload.updateGlobal({ slug: 'home', data: { about: { heading: 'Tiêu đề kiểm thử' } } })
    expect(requested).toEqual([['/', 'page']])
    requested.length = 0
    await payload.updateGlobal({ slug: 'home', data: { about: { heading: 'Tiêu đề khác' } }, context: { disableRevalidate: true } })
    expect(requested).toEqual([])
  })
})

describe('lỗi làm mới trang không làm hỏng việc lưu global', () => {
  test('revalidator ném lỗi thì lần lưu vẫn thành công và lỗi được ghi log', async () => {
    restore()
    restore = setRevalidator(() => {
      throw new Error('Lỗi làm mới giả lập')
    })
    const logged: unknown[] = []
    const original = payload.logger.error.bind(payload.logger)
    payload.logger.error = ((...args: unknown[]) => {
      logged.push(args)
    }) as typeof payload.logger.error
    try {
      const saved = await payload.updateGlobal({ slug: 'home', data: { about: { heading: 'Tiêu đề kiểm thử' } } })
      expect((saved.about as Record<string, unknown>).heading).toBe('Tiêu đề kiểm thử')
      expect(JSON.stringify(logged)).toContain('Không làm mới được trang sau khi lưu global')
    } finally {
      payload.logger.error = original
    }
  })
})

describe('global site-settings', () => {
  test('có đúng các ô thông tin site, đúng kiểu, localized và bắt buộc', () => {
    expect(shapesOf(globalConfig('site-settings') as unknown as SanitizedCollectionConfig)).toEqual({
      tagline: loc('text'),
      address: loc('textarea'),
      email: shape('email'),
      phone: shape('text'),
      openingHours: loc('text'),
      socialLinks: shape('array'),
      copyright: loc('text'),
      logo: shape('upload', { relationTo: 'media' }),
    })
    expect(rowShapes2('socialLinks')).toEqual({
      platform: shape('select', { required: true }),
      url: shape('text', { required: true }),
    })
  })

  test('logo nhận mọi loại ảnh, mô tả nói đúng điều đó', () => {
    const logo = topFields('site-settings').find((f) => f.name === 'logo')!
    expect(logo.filterOptions).toBeUndefined()
    expect(logo.admin?.description).toContain('mọi loại ảnh')
  })

  test('khách đọc được, editor không sửa được, admin sửa được', async () => {
    const asGuest = { user: undefined, overrideAccess: false as const }
    expect(await payload.findGlobal({ slug: 'site-settings', ...asGuest })).toBeDefined()

    const editor = await makeEditor(payload)
    await expect(
      payload.updateGlobal({ slug: 'site-settings', data: { tagline: 'Khẩu hiệu kiểm thử' }, user: editor, overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.updateGlobal({ slug: 'site-settings', data: { tagline: 'Khẩu hiệu kiểm thử' }, ...asGuest }),
    ).rejects.toThrow()

    const admin = { ...(await payload.find({ collection: 'users', where: { role: { equals: 'admin' } } })).docs[0], collection: 'users' }
    const saved = await payload.updateGlobal({
      slug: 'site-settings',
      data: { tagline: 'Khẩu hiệu kiểm thử', email: 'lien-he@kiem-thu.local' },
      user: admin,
      overrideAccess: false,
    })
    expect(saved.tagline).toBe('Khẩu hiệu kiểm thử')
    expect(saved.email).toBe('lien-he@kiem-thu.local')
  })

  test('mạng xã hội chỉ nhận đường dẫn http hoặc https', async () => {
    await expect(
      payload.updateGlobal({ slug: 'site-settings', data: { socialLinks: [{ platform: 'facebook', url: 'javascript:alert(1)' }] } }),
    ).rejects.toThrow()
    const saved = await payload.updateGlobal({
      slug: 'site-settings',
      data: { socialLinks: [{ platform: 'facebook', url: 'https://example.test/trang-thu' }] },
    })
    expect((saved.socialLinks as Array<{ url: string }>)[0].url).toBe('https://example.test/trang-thu')
  })

  test('lưu site-settings làm mới cả layout, vì header và footer nằm trên mọi trang', async () => {
    await payload.updateGlobal({ slug: 'site-settings', data: { tagline: 'Khẩu hiệu kiểm thử' } })
    expect(requested).toEqual([['/', 'layout']])
    requested.length = 0
    await payload.updateGlobal({ slug: 'site-settings', data: { tagline: 'Khác' }, context: { disableRevalidate: true } })
    expect(requested).toEqual([])
  })
})

function rowShapes2(array: string) {
  const arr = topFields('site-settings').find((f) => f.name === array)!
  return shapesOf(asConfig(arr.flattenedFields!))
}
