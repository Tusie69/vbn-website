import { describe, expect, test } from 'vitest'
import { POST_CATEGORIES } from '../../src/collections/posts'
import { breadcrumbItems, breadcrumbJsonLd } from '../../src/lib/breadcrumb'
import { MAIN_NAV, isActiveNav } from '../../src/lib/nav'
import {
  ABOUT_PATH,
  GALLERY_PATH,
  HOME_PATH,
  JOURNAL_PATH,
  MEMBERS_PATH,
  NEWS_PATH,
  PRODUCTS_PATH,
  PUBLICATIONS_HUB_PATH,
  PUBLICATIONS_PATH,
  SUBMISSIONS_PATH,
  CONTACT_PATH,
  ACHIEVEMENTS_PATH,
  HISTORY_PATH,
  PARTNERS_PATH,
  VISION_PATH,
  newsCategoryPath,
} from '../../src/lib/routes'
import vi from '../../src/i18n/vi.json' with { type: 'json' }

describe('breadcrumb', () => {
  test('breadcrumb sinh đúng chuỗi cho /an-pham/tap-san/so-1-2024', () => {
    const items = breadcrumbItems(`${JOURNAL_PATH}/so-1-2024`, {
      [`${JOURNAL_PATH}/so-1-2024`]: 'Số 1/2024',
    })
    expect(items).toEqual([
      { label: 'Trang chủ', href: HOME_PATH },
      { label: 'Ấn phẩm', href: PUBLICATIONS_HUB_PATH },
      { label: 'Tập san', href: JOURNAL_PATH },
      { label: 'Số 1/2024' },
    ])
  })

  test('mục cuối là trang đang xem nên không có liên kết, các mục trước đều có', () => {
    const items = breadcrumbItems(`${MEMBERS_PATH}/nguyen-van-a`, {
      [`${MEMBERS_PATH}/nguyen-van-a`]: 'Nguyễn Văn A',
    })
    expect(items.at(-1)).toEqual({ label: 'Nguyễn Văn A' })
    expect(items.slice(0, -1).every((item) => typeof item.href === 'string')).toBe(true)
    expect(items.map((item) => item.href)).toEqual([HOME_PATH, ABOUT_PATH, MEMBERS_PATH, undefined])
  })

  test('không có nhãn truyền vào thì mục cuối lấy chính đoạn đường dẫn, không để trống', () => {
    const items = breadcrumbItems(`${GALLERY_PATH}/trien-lam-2024`)
    expect(items.at(-1)).toEqual({ label: 'trien-lam-2024' })
  })

  test('nhãn truyền vào thắng nhãn trong sổ đăng ký, để trang tự đặt tên mục của mình', () => {
    const items = breadcrumbItems(JOURNAL_PATH, { [JOURNAL_PATH]: 'Tập san Bác Nhã' })
    expect(items.at(-1)).toEqual({ label: 'Tập san Bác Nhã' })
  })

  test('trang chủ không có breadcrumb', () => {
    expect(breadcrumbItems(HOME_PATH)).toEqual([])
  })

  test('dấu gạch chéo cuối và chuỗi truy vấn không sinh ra mục rỗng', () => {
    const expected = breadcrumbItems(ACHIEVEMENTS_PATH)
    expect(breadcrumbItems(`${ACHIEVEMENTS_PATH}/`)).toEqual(expected)
    expect(breadcrumbItems(`${ACHIEVEMENTS_PATH}?trang=2`)).toEqual(expected)
    expect(breadcrumbItems(`${ACHIEVEMENTS_PATH}#noi-dung`)).toEqual(expected)
  })

  test('mọi đoạn đường dẫn trong bảng mục 4 đều có nhãn tiếng Việt, không lọt slug thô', () => {
    const paths = [
      VISION_PATH,
      HISTORY_PATH,
      MEMBERS_PATH,
      PARTNERS_PATH,
      ACHIEVEMENTS_PATH,
      JOURNAL_PATH,
      PUBLICATIONS_PATH,
      SUBMISSIONS_PATH,
      PRODUCTS_PATH,
      NEWS_PATH,
      GALLERY_PATH,
      CONTACT_PATH,
      ...POST_CATEGORIES.map((c) => newsCategoryPath(c.value)),
    ]
    for (const path of paths) {
      for (const item of breadcrumbItems(path)) {
        expect(item.label, `${path}: nhãn của ${item.href ?? path}`).not.toMatch(/^[a-z0-9-]+$/)
      }
    }
  })

  test('breadcrumb có đánh dấu dữ liệu có cấu trúc', () => {
    const items = breadcrumbItems(`${JOURNAL_PATH}/so-1-2024`, {
      [`${JOURNAL_PATH}/so-1-2024`]: 'Số 1/2024',
    })
    expect(breadcrumbJsonLd(items)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: HOME_PATH },
        { '@type': 'ListItem', position: 2, name: 'Ấn phẩm', item: PUBLICATIONS_HUB_PATH },
        { '@type': 'ListItem', position: 3, name: 'Tập san', item: JOURNAL_PATH },
        { '@type': 'ListItem', position: 4, name: 'Số 1/2024' },
      ],
    })
  })

  test('dữ liệu có cấu trúc đánh số liên tục từ 1 và chỉ mục cuối thiếu item', () => {
    const jsonLd = breadcrumbJsonLd(breadcrumbItems(`${MEMBERS_PATH}/nguyen-van-a`))
    expect(jsonLd.itemListElement.map((e) => e.position)).toEqual([1, 2, 3, 4])
    expect(jsonLd.itemListElement.filter((e) => e.item === undefined)).toHaveLength(1)
    expect(jsonLd.itemListElement.at(-1)?.item).toBeUndefined()
  })
})

describe('menu chính', () => {
  test('đúng bảy mục, đúng thứ tự và đường dẫn của bảng mục 2', () => {
    expect(MAIN_NAV.map((item) => [item.label, item.href])).toEqual([
      ['Giới thiệu', ABOUT_PATH],
      ['Thành tựu', ACHIEVEMENTS_PATH],
      ['Ấn phẩm', PUBLICATIONS_HUB_PATH],
      ['Sản phẩm', PRODUCTS_PATH],
      ['Tin tức & Sự kiện', NEWS_PATH],
      ['Thư viện', GALLERY_PATH],
      ['Liên hệ', CONTACT_PATH],
    ])
  })

  test('chỉ ba mục có menu xổ xuống, đúng các đường dẫn con của bảng mục 2', () => {
    const withChildren = MAIN_NAV.filter((item) => item.children)
    expect(withChildren.map((item) => item.href)).toEqual([ABOUT_PATH, PUBLICATIONS_HUB_PATH, NEWS_PATH])
    expect(withChildren[0].children?.map((c) => c.href)).toEqual([VISION_PATH, HISTORY_PATH, MEMBERS_PATH, PARTNERS_PATH])
    expect(withChildren[1].children?.map((c) => c.href)).toEqual([JOURNAL_PATH, PUBLICATIONS_PATH, SUBMISSIONS_PATH])
    expect(withChildren[2].children?.map((c) => c.href)).toEqual(
      POST_CATEGORIES.map((c) => newsCategoryPath(c.value)),
    )
  })

  test('mục Sản phẩm là liên kết nội bộ, không mở tab mới', () => {
    const products = MAIN_NAV.find((item) => item.href === PRODUCTS_PATH)
    expect(products).toBeDefined()
    expect(products?.children).toBeUndefined()
    expect(products?.href.startsWith('/')).toBe(true)
  })

  test('mục đang xem nhận dạng đúng cả khi đang ở trang con', () => {
    expect(isActiveNav(ABOUT_PATH, ABOUT_PATH)).toBe(true)
    expect(isActiveNav(HISTORY_PATH, ABOUT_PATH)).toBe(true)
    expect(isActiveNav(`${MEMBERS_PATH}/nguyen-van-a`, ABOUT_PATH)).toBe(true)
    expect(isActiveNav(HISTORY_PATH, ACHIEVEMENTS_PATH)).toBe(false)
  })

  test('đường dẫn chỉ trùng tiền tố chuỗi không bị coi là đang xem', () => {
    expect(isActiveNav(`${PRODUCTS_PATH}-cu`, PRODUCTS_PATH)).toBe(false)
    expect(isActiveNav(`${NEWS_PATH}xyz`, NEWS_PATH)).toBe(false)
  })

  test('trang chủ không làm mục nào trong bảy mục sáng lên', () => {
    for (const item of MAIN_NAV) expect(isActiveNav(HOME_PATH, item.href)).toBe(false)
  })
})

describe('chữ hiển thị', () => {
  test('nhãn chuyên mục tin trong vi.json khớp nhãn trong collection, không lệch nhau', () => {
    expect(vi.nav.newsCategories).toEqual(
      Object.fromEntries(POST_CATEGORIES.map((c) => [c.value, c.label])),
    )
  })

  test('không nhãn menu nào bị bỏ trống', () => {
    for (const item of MAIN_NAV) {
      expect(item.label.trim()).not.toBe('')
      for (const child of item.children ?? []) expect(child.label.trim()).not.toBe('')
    }
  })
})
