'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import vi from '../../i18n/vi.json' with { type: 'json' }
import { MAIN_NAV, isActiveNav, type NavItem } from '../../lib/nav'
import { HOME_PATH, SEARCH_PATH } from '../../lib/routes'

/** Logo trong `site-settings`. Chỉ cần đường dẫn ảnh và chữ thay thế, nên không buộc vào kiểu Media đầy đủ. */
export type HeaderLogo = { url?: string | null; alt?: string | null; width?: number | null; height?: number | null }

export type HeaderProps = {
  /** Logo lấy từ global `site-settings`. Không có thì header hiện tên viết ngắn của Viện. */
  logo?: HeaderLogo | null
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M16.5 16.5 21 21" strokeLinecap="round" />
    </svg>
  )
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      {open ? (
        <path d="M6 6l12 12M18 6 6 18" />
      ) : (
        <path d="M3 6h18M3 12h18M3 18h18" />
      )}
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/**
 * Header công khai: cố định khi cuộn, nền trắng, đổ bóng nhẹ khi đã cuộn (đặc tả mục 3).
 *
 * Bảy mục của bảng mục 2 nằm trong một thẻ `nav` duy nhất và dùng chung một danh sách; CSS đổi cách
 * trình bày theo bề rộng thay vì dựng hai menu song song, nên không có liên kết nào bị nhân đôi
 * trong DOM. Dưới 992px cả danh sách thành tấm đổ xuống sau ba gạch.
 *
 * Mục con mở bằng cách bấm nút, ở mọi bề rộng. Trên máy tính có chuột, CSS mở thêm bằng
 * `:hover` và `:focus-within` (nên bàn phím cũng mở được); chỗ nào không có chuột thì nút vẫn còn,
 * nên không có hành vi nào chỉ đạt được bằng di chuột qua.
 */
export function Header({ logo }: HeaderProps) {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null)

  useEffect(() => {
    // Đọc ngay một lần: trang có thể mở ra ở giữa trang khi người xem quay lại hoặc theo neo.
    const onScroll = () => setScrolled(window.scrollY > 0)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Chuyển trang thì đóng mọi thứ đang mở, kẻo tấm menu che trang mới.
  useEffect(() => {
    setMenuOpen(false)
    setOpenSubmenu(null)
  }, [pathname])

  /*
   * Escape đóng menu đang mở, nghe ở cấp document chứ không ở riêng thẻ header: bấm chuột vào một nút
   * không chắc đưa tiêu điểm vào nút đó (Safari theo lệ macOS thì không), nên phím bấm sau đó có thể
   * rơi vào body. Nghe ở header thì Escape im lặng đúng lúc người xem cần thoát khỏi tấm menu.
   */
  useEffect(() => {
    if (!menuOpen && openSubmenu === null) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      setOpenSubmenu(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen, openSubmenu])

  const renderItem = (item: NavItem) => {
    const active = isActiveNav(pathname, item.href)
    const submenuOpen = openSubmenu === item.href
    // Id dùng cho aria-controls: đường dẫn có dấu gạch chéo, đổi sang gạch ngang cho dễ tra.
    const submenuId = `muc-con${item.href.replace(/\//g, '-')}`
    return (
      <li className="vbn-nav-item" key={item.href}>
        <Link className="vbn-nav-link" href={item.href} aria-current={active ? 'page' : undefined}>
          {item.label}
        </Link>
        {item.children ? (
          <>
            <button
              type="button"
              className="vbn-submenu-toggle"
              data-submenu-toggle={item.href}
              aria-expanded={submenuOpen}
              aria-controls={submenuId}
              aria-label={`${submenuOpen ? vi.nav.closeSubmenu : vi.nav.openSubmenu} ${item.label}`}
              onClick={() => setOpenSubmenu(submenuOpen ? null : item.href)}
            >
              <ChevronIcon />
            </button>
            <ul className="vbn-submenu" id={submenuId} data-submenu={item.href} data-open={submenuOpen}>
              {item.children.map((child) => (
                <li key={child.href}>
                  <Link
                    className="vbn-submenu-link"
                    href={child.href}
                    aria-current={isActiveNav(pathname, child.href) ? 'page' : undefined}
                  >
                    {child.label}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </li>
    )
  }

  return (
    <header className="vbn-header" data-scrolled={scrolled}>
      <div className="vbn-container vbn-header-inner">
        <Link className="vbn-logo-link" data-logo href={HOME_PATH}>
          {logo?.url ? (
            // Ảnh logo do quản trị viên tải lên, cỡ bất kỳ: cao 48px, rộng theo tỉ lệ.
            <img
              className="vbn-logo-mark"
              data-logo-mark
              src={logo.url}
              alt={logo.alt ?? vi.nav.logoAlt}
              height={48}
              width={logo.width && logo.height ? Math.round((logo.width / logo.height) * 48) : undefined}
            />
          ) : (
            <span className="vbn-logo-mark" data-logo-mark>
              {vi.site.shortName}
            </span>
          )}
        </Link>

        <nav className="vbn-nav" aria-label={vi.nav.label}>
          <ul className="vbn-nav-list" id="menu-chinh" data-open={menuOpen}>
            {MAIN_NAV.map(renderItem)}
          </ul>
        </nav>

        <Link className="vbn-icon-button" href={SEARCH_PATH} aria-label={vi.nav.search}>
          <SearchIcon />
        </Link>

        <button
          type="button"
          className="vbn-icon-button vbn-hamburger"
          data-hamburger
          aria-expanded={menuOpen}
          aria-controls="menu-chinh"
          aria-label={menuOpen ? vi.nav.closeMenu : vi.nav.openMenu}
          onClick={() => {
            setOpenSubmenu(null)
            setMenuOpen(!menuOpen)
          }}
        >
          <MenuIcon open={menuOpen} />
        </button>
      </div>
    </header>
  )
}
