/**
 * Breadcrumb: chuỗi mục từ trang chủ tới trang đang xem, kèm dữ liệu có cấu trúc BreadcrumbList.
 *
 * Tách khỏi thành phần hiển thị để kiểm thử được không cần DOM, và để mọi trang dựng chuỗi theo cùng
 * một luật thay vì mỗi trang tự liệt kê mục của mình.
 *
 * Nhãn của các đường dẫn cố định tra trong sổ đăng ký dưới đây; nhãn của trang nội dung (số tập san,
 * thành viên, album, tin) thì trang tự truyền vào qua `labels`, vì chỉ trang mới biết tiêu đề tài liệu.
 */
import vi from '../i18n/vi.json' with { type: 'json' }
import {
  ABOUT_PATH,
  ACHIEVEMENTS_PATH,
  CONTACT_PATH,
  DATA_POLICY_PATH,
  FAQ_PATH,
  GALLERY_PATH,
  HISTORY_PATH,
  HOME_PATH,
  JOURNAL_PATH,
  MEMBERS_PATH,
  NEWS_PATH,
  PARTNERS_PATH,
  PRODUCTS_PATH,
  PUBLICATIONS_HUB_PATH,
  PUBLICATIONS_PATH,
  SEARCH_PATH,
  SUBMISSIONS_PATH,
  THANK_YOU_PATH,
  VISION_PATH,
  newsCategoryPath,
} from './routes'

export type BreadcrumbItem = { label: string; href?: string }

export type BreadcrumbListItem = {
  '@type': 'ListItem'
  position: number
  name: string
  item?: string
}

export type BreadcrumbJsonLd = {
  '@context': 'https://schema.org'
  '@type': 'BreadcrumbList'
  itemListElement: BreadcrumbListItem[]
}

/** Nhãn tiếng Việt của mọi đường dẫn cố định trong bảng mục 4. */
const LABELS: Record<string, string> = {
  [HOME_PATH]: vi.nav.home,
  [ABOUT_PATH]: vi.nav.about,
  [VISION_PATH]: vi.nav.vision,
  [HISTORY_PATH]: vi.nav.history,
  [MEMBERS_PATH]: vi.nav.members,
  [PARTNERS_PATH]: vi.nav.partners,
  [ACHIEVEMENTS_PATH]: vi.nav.achievements,
  [PUBLICATIONS_HUB_PATH]: vi.nav.publications,
  [JOURNAL_PATH]: vi.nav.journal,
  [PUBLICATIONS_PATH]: vi.nav.books,
  [SUBMISSIONS_PATH]: vi.nav.submissions,
  [PRODUCTS_PATH]: vi.nav.products,
  [NEWS_PATH]: vi.nav.news,
  [GALLERY_PATH]: vi.nav.gallery,
  [CONTACT_PATH]: vi.nav.contact,
  [FAQ_PATH]: vi.nav.faq,
  [SEARCH_PATH]: vi.nav.search,
  [THANK_YOU_PATH]: vi.nav.thankYou,
  [DATA_POLICY_PATH]: vi.nav.dataPolicy,
  ...Object.fromEntries(
    Object.entries(vi.nav.newsCategories).map(([value, label]) => [newsCategoryPath(value), label]),
  ),
}

/** Bỏ chuỗi truy vấn, mảnh neo và dấu gạch chéo cuối, để không sinh ra mục rỗng. */
function normalize(pathname: string): string {
  const path = pathname.split(/[?#]/, 1)[0]
  const trimmed = path.replace(/\/+$/, '')
  return trimmed === '' ? HOME_PATH : trimmed
}

/**
 * Chuỗi breadcrumb của một đường dẫn. Trang chủ trả về chuỗi rỗng: đặc tả mục 3 nói breadcrumb hiện ở
 * mọi trang trừ trang chủ. Mục cuối là trang đang xem nên không có liên kết.
 */
export function breadcrumbItems(pathname: string, labels: Record<string, string> = {}): BreadcrumbItem[] {
  const path = normalize(pathname)
  if (path === HOME_PATH) return []

  const items: BreadcrumbItem[] = [{ label: LABELS[HOME_PATH], href: HOME_PATH }]
  let acc = ''
  for (const segment of path.slice(1).split('/')) {
    acc += `/${segment}`
    // Nhãn trang truyền vào thắng sổ đăng ký: trang biết tiêu đề thật của tài liệu nó đang hiện.
    items.push({ label: labels[acc] ?? LABELS[acc] ?? segment, href: acc })
  }

  const last = items[items.length - 1]
  items[items.length - 1] = { label: last.label }
  return items
}

/** Dữ liệu có cấu trúc BreadcrumbList. Mục cuối không có `item` vì nó là trang đang xem. */
export function breadcrumbJsonLd(items: BreadcrumbItem[]): BreadcrumbJsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem' as const,
      position: index + 1,
      name: item.label,
      ...(item.href === undefined ? {} : { item: item.href }),
    })),
  }
}
