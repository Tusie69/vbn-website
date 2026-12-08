/**
 * Menu chính: bảy mục và ba menu xổ xuống của bảng mục 2 đặc tả — một nơi duy nhất.
 *
 * Header dùng để dựng menu, footer dùng cho cột liên kết nhanh. Đường dẫn nhập từ `routes.ts`,
 * nhãn nhập từ `vi.json`: không gõ lại chuỗi đường dẫn hay chữ hiển thị ở đây.
 *
 * Nhãn ba chuyên mục tin trùng với nhãn trong `collections/posts.ts`. Không import trực tiếp từ đó
 * vì module ấy kéo theo cả Payload, mà header là thành phần client; thay vào đó `vi.json` giữ nhãn và
 * một test ghim hai bên không được lệch nhau.
 */
import vi from '../i18n/vi.json' with { type: 'json' }
import {
  ABOUT_PATH,
  ACHIEVEMENTS_PATH,
  CONTACT_PATH,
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
  SUBMISSIONS_PATH,
  VISION_PATH,
  newsCategoryPath,
} from './routes'

export type NavLink = { label: string; href: string }
export type NavItem = NavLink & { children?: NavLink[] }

const newsCategories: NavLink[] = Object.entries(vi.nav.newsCategories).map(([value, label]) => ({
  label,
  href: newsCategoryPath(value),
}))

export const MAIN_NAV: NavItem[] = [
  {
    label: vi.nav.about,
    href: ABOUT_PATH,
    children: [
      { label: vi.nav.vision, href: VISION_PATH },
      { label: vi.nav.history, href: HISTORY_PATH },
      { label: vi.nav.members, href: MEMBERS_PATH },
      { label: vi.nav.partners, href: PARTNERS_PATH },
    ],
  },
  { label: vi.nav.achievements, href: ACHIEVEMENTS_PATH },
  {
    label: vi.nav.publications,
    href: PUBLICATIONS_HUB_PATH,
    children: [
      { label: vi.nav.journal, href: JOURNAL_PATH },
      { label: vi.nav.books, href: PUBLICATIONS_PATH },
      { label: vi.nav.submissions, href: SUBMISSIONS_PATH },
    ],
  },
  // Mục Sản phẩm là liên kết nội bộ thường tới trang /san-pham. Thẻ từng thương hiệu trên trang đó mới
  // dẫn ra web riêng và mở tab mới; một mục menu không thể trỏ tới nhiều website.
  { label: vi.nav.products, href: PRODUCTS_PATH },
  { label: vi.nav.news, href: NEWS_PATH, children: newsCategories },
  { label: vi.nav.gallery, href: GALLERY_PATH },
  { label: vi.nav.contact, href: CONTACT_PATH },
]

/**
 * Mục menu nào đang được xem. Trang con làm sáng mục cha, nên `/gioi-thieu/lich-su` làm sáng Giới thiệu.
 * So khớp theo đoạn đường dẫn chứ không theo tiền tố chuỗi, kẻo `/san-pham-cu` làm sáng Sản phẩm.
 */
export function isActiveNav(pathname: string, href: string): boolean {
  if (href === HOME_PATH) return pathname === HOME_PATH
  return pathname === href || pathname.startsWith(`${href}/`)
}
