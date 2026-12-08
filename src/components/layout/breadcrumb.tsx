import Link from 'next/link'
import vi from '../../i18n/vi.json' with { type: 'json' }
import { type BreadcrumbItem, breadcrumbJsonLd } from '../../lib/breadcrumb'

export type BreadcrumbProps = {
  /** Chuỗi mục từ trang chủ tới trang đang xem. Dựng bằng `breadcrumbItems` trong `lib/breadcrumb`. */
  items: BreadcrumbItem[]
}

/**
 * Breadcrumb đặt ngay dưới ảnh bìa trang, chữ 14px, kèm dữ liệu có cấu trúc BreadcrumbList (mục 3).
 *
 * Chuỗi rỗng thì không dựng gì: đặc tả yêu cầu breadcrumb ở mọi trang trừ trang chủ, và
 * `breadcrumbItems('/')` trả về chuỗi rỗng, nên trang chủ không cần tự nhớ luật đó.
 */
export function Breadcrumb({ items }: BreadcrumbProps) {
  if (items.length === 0) return null

  return (
    <nav className="vbn-breadcrumb" aria-label={vi.breadcrumb.label}>
      <div className="vbn-container">
        <ol className="vbn-breadcrumb-list">
          {items.map((item, index) => (
            <li key={item.href ?? `${index}-${item.label}`}>
              {index > 0 ? (
                <span className="vbn-breadcrumb-separator" aria-hidden="true">
                  /{' '}
                </span>
              ) : null}
              {item.href ? (
                <Link href={item.href}>{item.label}</Link>
              ) : (
                <span aria-current="page">{item.label}</span>
              )}
            </li>
          ))}
        </ol>
      </div>
      <script
        type="application/ld+json"
        // Nhãn mục lấy từ tiêu đề tài liệu trong CMS, nên thoát dấu `<` kẻo một tiêu đề đóng được thẻ script.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(items)).replace(/</g, '\\u003c') }}
      />
    </nav>
  )
}
