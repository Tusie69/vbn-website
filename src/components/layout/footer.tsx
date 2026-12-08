import Link from 'next/link'
import type { SiteSetting } from '../../payload-types'
import { SOCIAL_PLATFORMS } from '../../globals/site-settings'
import vi from '../../i18n/vi.json' with { type: 'json' }
import { MAIN_NAV } from '../../lib/nav'

export type FooterProps = {
  /** Global `site-settings`. Chưa ai lưu global thì truyền null: footer vẫn dựng đủ bốn cột. */
  settings?: Partial<SiteSetting> | null
}

const PLATFORM_LABELS: Record<string, string> = Object.fromEntries(
  SOCIAL_PLATFORMS.map((platform) => [platform.value, platform.label]),
)

function text(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim()
  return trimmed === '' ? null : trimmed
}

/**
 * Footer công khai: nền primary-dark, chữ trắng, bốn cột và dòng bản quyền ở dưới cùng (đặc tả mục 3).
 *
 * Nội dung lấy từ global `site-settings`. Bốn cột luôn dựng đủ dù global còn trống, vì bộ khung của
 * trang không được đổi hình theo việc quản trị viên đã điền tới đâu; chỉ từng dòng giá trị mới ẩn khi
 * chưa có. Dòng bản quyền có bản mặc định để chân trang không bao giờ trống.
 */
export function Footer({ settings }: FooterProps) {
  const tagline = text(settings?.tagline)
  const address = text(settings?.address)
  const email = text(settings?.email)
  const phone = text(settings?.phone)
  const openingHours = text(settings?.openingHours)
  const socialLinks = settings?.socialLinks ?? []
  const copyright =
    text(settings?.copyright) ??
    vi.footer.copyrightFallback.replace('{year}', String(new Date().getFullYear())).replace('{site}', vi.site.name)

  return (
    <footer className="vbn-footer">
      <div className="vbn-container">
        <div className="vbn-footer-columns">
          <div data-footer-column>
            <p className="vbn-footer-heading">{vi.site.name}</p>
            {tagline ? (
              <p className="vbn-footer-text vbn-footer-tagline" data-footer-tagline>
                {tagline}
              </p>
            ) : null}
          </div>

          <div data-footer-column>
            <p className="vbn-footer-heading">{vi.footer.quickLinks}</p>
            <ul className="vbn-footer-list">
              {MAIN_NAV.map((item) => (
                <li key={item.href}>
                  <Link className="vbn-footer-link" href={item.href}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div data-footer-column>
            <p className="vbn-footer-heading">{vi.footer.contactHeading}</p>
            {address ? <p className="vbn-footer-text">{address}</p> : null}
            {email ? (
              <p className="vbn-footer-text">
                <a className="vbn-footer-link" href={`mailto:${email}`}>
                  {email}
                </a>
              </p>
            ) : null}
            {phone ? (
              <p className="vbn-footer-text">
                <a className="vbn-footer-link" href={`tel:${phone.replace(/\s+/g, '')}`}>
                  {phone}
                </a>
              </p>
            ) : null}
            {openingHours ? (
              <p className="vbn-footer-text">
                {vi.footer.openingHours}: {openingHours}
              </p>
            ) : null}
          </div>

          <div data-footer-column>
            <p className="vbn-footer-heading">{vi.footer.socialHeading}</p>
            <ul className="vbn-footer-list">
              {socialLinks.map((link) => {
                const label = PLATFORM_LABELS[link.platform] ?? link.platform
                return (
                  <li key={link.id ?? link.url}>
                    <a
                      className="vbn-footer-link"
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={vi.footer.socialLinkLabel.replace('{platform}', label)}
                    >
                      {label}
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>

        <div className="vbn-footer-bottom">
          <p className="vbn-footer-copyright" data-copyright>
            {copyright}
          </p>
        </div>
      </div>
    </footer>
  )
}
