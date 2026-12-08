import { type Locator, type Page, expect, test } from '@playwright/test'
import { CONTACT_PATH, GALLERY_PATH, HOME_PATH, PRODUCTS_PATH, SEARCH_PATH } from '../../src/lib/routes'
import { MAIN_NAV } from '../../src/lib/nav'
import vi from '../../src/i18n/vi.json' with { type: 'json' }

/** Ngưỡng menu thu vào ba gạch: dưới md (992px) hiện ba gạch, từ md hiện đủ bảy mục. */
const MENU_BREAKPOINT = 992
const MIN_TARGET = 44

/**
 * Mở trang chủ ở một bề rộng. Đổi bề rộng rồi mới mở trang, vì ở ngữ cảnh thiết bị di động việc đổi
 * bề rộng tự nạp lại trang: mở trang trước thì lần nạp lại ấy xoá sạch thứ vừa dựng được.
 */
async function openAt(page: Page, width: number, height = 900): Promise<void> {
  await page.setViewportSize({ width, height })
  await page.waitForLoadState('load')
  await page.goto(HOME_PATH)
}

/** Trang chủ chưa có nội dung dài, mà header chỉ đổ bóng khi đã cuộn: thêm khoảng đệm để cuộn được. */
async function scrollDown(page: Page, to: number): Promise<void> {
  await page.evaluate((height) => {
    const spacer = document.createElement('div')
    spacer.id = 'khoang-dem-kiem-thu'
    spacer.style.height = `${height}px`
    document.body.append(spacer)
  }, 3000)
  await page.evaluate((y) => window.scrollTo(0, y), to)
  // Chắc chắn trang đã cuộn thật, để lỗi về sau không bị hiểu nhầm thành lỗi của header.
  await expect.poll(async () => await page.evaluate(() => window.scrollY), { timeout: 2000 }).toBeGreaterThan(0)
}

/** Nút mở mục con chỉ hiện ở nơi không mở được bằng di chuột; nơi có chuột thì bàn phím dùng focus. */
async function openSubmenuByKeyboard(page: Page, href: string): Promise<void> {
  const toggle = page.locator(`header nav button[data-submenu-toggle="${href}"]`)
  if (await toggle.isVisible()) {
    await toggle.focus()
    await page.keyboard.press('Enter')
  } else {
    await page.locator(`header nav > ul > li > a[href="${href}"]`).focus()
  }
}

async function boxOf(locator: Locator): Promise<{ width: number; height: number; x: number; y: number } | null> {
  return await locator.boundingBox()
}

/** Mọi vùng bấm đang hiện trong một khu vực, kèm nhãn để báo lỗi chỉ đúng chỗ. */
async function visibleTargets(scope: Locator): Promise<{ name: string; width: number; height: number }[]> {
  const elements = scope.locator('a, button')
  const found: { name: string; width: number; height: number }[] = []
  for (let i = 0; i < (await elements.count()); i += 1) {
    const element = elements.nth(i)
    const box = await boxOf(element)
    if (!box || box.width === 0 || box.height === 0) continue
    const name =
      (await element.getAttribute('aria-label')) ||
      (await element.innerText()) ||
      (await element.evaluate((el) => el.outerHTML.slice(0, 80)))
    found.push({ name: name.replace(/\s+/g, ' ').trim(), width: box.width, height: box.height })
  }
  return found
}

test.describe('khung giao diện công khai', () => {
  test('header cố định khi cuộn và đổ bóng sau khi đã cuộn', async ({ page }) => {
    await page.goto(HOME_PATH)
    const header = page.locator('header')
    await expect(header).toHaveCSS('position', 'fixed')

    const atTop = await header.evaluate((el) => getComputedStyle(el).boxShadow)
    expect(atTop, 'ở đầu trang header không đổ bóng').toBe('none')

    await scrollDown(page, 600)
    await expect(header).toHaveAttribute('data-scrolled', 'true')

    const box = await boxOf(header)
    expect(box?.y, 'header vẫn nằm sát đỉnh khung nhìn sau khi cuộn').toBeCloseTo(0, 0)
    const scrolled = await header.evaluate((el) => getComputedStyle(el).boxShadow)
    expect(scrolled, 'đã cuộn thì header đổ bóng').not.toBe('none')

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(header).toHaveAttribute('data-scrolled', 'false')
    // Bóng mờ dần theo transition, nên chờ nó tắt hẳn chứ không đo ngay giữa lúc đang mờ.
    await expect
      .poll(async () => await header.evaluate((el) => getComputedStyle(el).boxShadow), { timeout: 2000 })
      .toBe('none')
  })

  test('nội dung chính không bị header cố định che', async ({ page }) => {
    await page.goto(HOME_PATH)
    const header = await boxOf(page.locator('header'))
    const main = await boxOf(page.locator('main'))
    expect(header).not.toBeNull()
    expect(main).not.toBeNull()
    expect(main!.y, 'main bắt đầu dưới header').toBeGreaterThanOrEqual(header!.height - 1)
  })

  test('logo cao 48px và dẫn về trang chủ', async ({ page }) => {
    await page.goto(HOME_PATH)
    const logoLink = page.locator('header a[data-logo]')
    await expect(logoLink).toHaveAttribute('href', HOME_PATH)
    const box = await boxOf(logoLink.locator('[data-logo-mark]'))
    expect(box?.height, 'logo cao 48px theo mục 3').toBeCloseTo(48, 0)
  })

  test('mục đang xem được gạch chân màu chính', async ({ page }) => {
    await page.goto(HOME_PATH)
    // Trang chủ không phải một trong bảy mục, nên không mục nào được đánh dấu đang xem.
    await expect(page.locator('header [aria-current="page"]')).toHaveCount(0)

    // Bảy mục đều dùng cùng một luật gạch chân; đánh dấu một mục rồi đo chính CSS đang chạy.
    const link = page.locator('header nav a', { hasText: vi.nav.gallery }).first()
    await expect(link).toHaveAttribute('href', GALLERY_PATH)
    const before = await link.evaluate((el) => getComputedStyle(el).borderBottomWidth)
    await link.evaluate((el) => el.setAttribute('aria-current', 'page'))
    const after = await link.evaluate((el) => ({
      width: getComputedStyle(el).borderBottomWidth,
      color: getComputedStyle(el).borderBottomColor,
    }))
    expect(before, 'mục không được xem thì không có gạch chân').toBe('0px')
    expect(Number.parseFloat(after.width), 'mục đang xem có gạch chân').toBeGreaterThan(0)
    // --vbn-primary = #135DA3
    expect(after.color, 'gạch chân dùng màu chính').toBe('rgb(19, 93, 163)')
  })

  test('bảy mục hiện đủ trên máy tính và thu vào ba gạch trên điện thoại', async ({ page }) => {
    await openAt(page, 1280, 900)
    const hamburger = page.locator('header button[data-hamburger]')
    const topLinks = page.locator('header nav > ul > li > a')
    await expect(topLinks).toHaveCount(MAIN_NAV.length)
    await expect(topLinks).toHaveText(MAIN_NAV.map((item) => item.label))
    for (const item of MAIN_NAV) {
      await expect(page.locator(`header nav > ul > li > a[href="${item.href}"]`)).toBeVisible()
    }
    await expect(hamburger).toBeHidden()

    await page.setViewportSize({ width: MENU_BREAKPOINT - 1, height: 900 })
    await expect(hamburger).toBeVisible()
    await expect(topLinks.first()).toBeHidden()
  })

  test('menu ba gạch trên 375px mở được bằng bàn phím, mục con mở bằng cách bấm', async ({ page }) => {
    await openAt(page, 375, 800)

    const hamburger = page.locator('header button[data-hamburger]')
    const panel = page.locator('header nav > ul')
    await expect(hamburger).toHaveAttribute('aria-expanded', 'false')
    await expect(panel).toBeHidden()

    // Mở bằng bàn phím: đi tới nút bằng Tab rồi bấm Enter, không dùng chuột.
    let reached = false
    for (let step = 0; step < 12 && !reached; step += 1) {
      await page.keyboard.press('Tab')
      reached = await hamburger.evaluate((el) => el === document.activeElement)
    }
    expect(reached, 'Tab tới được nút ba gạch').toBe(true)
    await page.keyboard.press('Enter')
    await expect(hamburger).toHaveAttribute('aria-expanded', 'true')
    await expect(panel).toBeVisible()

    const parent = MAIN_NAV.find((item) => item.children)!
    const toggle = page.locator(`header nav button[data-submenu-toggle="${parent.href}"]`)
    const submenu = page.locator(`header nav ul[data-submenu="${parent.href}"]`)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(submenu).toBeHidden()

    // Di chuột qua không được mở: trên điện thoại chỉ cách bấm mới mở mục con.
    await page.locator(`header nav a[href="${parent.href}"]`).hover()
    await expect(submenu).toBeHidden()

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(submenu).toBeVisible()
    for (const child of parent.children!) {
      await expect(submenu.locator(`a[href="${child.href}"]`)).toBeVisible()
    }

    // Bấm lại thì đóng, và Escape đóng cả menu.
    await toggle.click()
    await expect(submenu).toBeHidden()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(hamburger).toHaveAttribute('aria-expanded', 'false')
  })

  test('mọi mục con đều mở được bằng bàn phím, không cần di chuột', async ({ page }) => {
    await openAt(page, 375, 800)
    await page.locator('header button[data-hamburger]').click()
    for (const item of MAIN_NAV.filter((i) => i.children)) {
      const toggle = page.locator(`header nav button[data-submenu-toggle="${item.href}"]`)
      const submenu = page.locator(`header nav ul[data-submenu="${item.href}"]`)
      await toggle.focus()
      await page.keyboard.press('Enter')
      await expect(submenu, `${item.label}: Enter mở mục con`).toBeVisible()
      await toggle.focus()
      await page.keyboard.press(' ')
      await expect(submenu, `${item.label}: dấu cách đóng mục con`).toBeHidden()
    }
  })

  test('ba mục con trên máy tính mở được bằng bàn phím', async ({ page }) => {
    await openAt(page, 1280, 900)
    for (const item of MAIN_NAV.filter((i) => i.children)) {
      const submenu = page.locator(`header nav ul[data-submenu="${item.href}"]`)
      await expect(submenu).toBeHidden()
      await openSubmenuByKeyboard(page, item.href)
      await expect(submenu, `${item.label}: mục con mở bằng bàn phím`).toBeVisible()
      for (const child of item.children!) {
        await expect(submenu.locator(`a[href="${child.href}"]`)).toBeVisible()
      }
    }
  })

  test('mục Sản phẩm là liên kết nội bộ thường, không mở tab mới', async ({ page }) => {
    await openAt(page, 1280, 900)
    const products = page.locator('header nav > ul > li > a', { hasText: vi.nav.products })
    await expect(products).toHaveAttribute('href', PRODUCTS_PATH)
    await expect(products).not.toHaveAttribute('target', /.*/)
    await expect(products).not.toHaveAttribute('rel', /.*/)
  })

  test('biểu tượng tìm kiếm nằm bên phải header và dẫn tới trang tìm kiếm', async ({ page }) => {
    await openAt(page, 1280, 900)
    const search = page.locator(`header a[href="${SEARCH_PATH}"]`)
    await expect(search).toHaveAttribute('aria-label', vi.nav.search)
    const searchBox = await boxOf(search)
    const navBox = await boxOf(page.locator('header nav'))
    expect(searchBox!.x, 'tìm kiếm nằm bên phải menu').toBeGreaterThan(navBox!.x + navBox!.width / 2)
  })

  test('liên kết bỏ qua menu hiện khi được chọn, Enter nhảy tới main', async ({ page }) => {
    await page.goto(HOME_PATH)
    const skip = page.locator('a[data-skip-link]')
    await expect(skip).toHaveText(vi.skip.toContent)

    // Là vùng bấm đầu tiên của trang, trước cả logo: bàn phím gặp nó trước mọi thứ khác.
    const first = await page.locator('body a, body button').first().getAttribute('data-skip-link')
    expect(first, 'liên kết bỏ qua menu đứng đầu thứ tự duyệt').not.toBeNull()

    const hidden = await boxOf(skip)
    expect(hidden!.width, 'chưa được chọn thì liên kết không chiếm chỗ').toBeLessThanOrEqual(2)

    await skip.focus()
    await expect(skip).toBeFocused()
    const shown = await boxOf(skip)
    expect(shown!.width, 'được chọn thì liên kết hiện ra đọc được').toBeGreaterThan(100)
    expect(shown!.height, 'vùng bấm tối thiểu 44px').toBeGreaterThanOrEqual(MIN_TARGET)
    expect(shown!.y, 'liên kết hiện trong khung nhìn').toBeGreaterThanOrEqual(0)

    await page.keyboard.press('Enter')
    const target = await page.locator('main').getAttribute('id')
    expect(new URL(page.url()).hash).toBe(`#${target}`)
    await expect(page.locator('main')).toBeFocused()
  })

  test('tab lần đầu là tới liên kết bỏ qua menu', async ({ page, browserName }) => {
    // Safari theo mặc định không cho Tab dừng ở liên kết (tuỳ chọn "Press Tab to highlight each item"),
    // nên thứ tự Tab chỉ kiểm được trên Chromium và Firefox. Phần còn lại test ở trên đã phủ.
    test.skip(browserName === 'webkit', 'WebKit không đưa tiêu điểm vào liên kết bằng Tab')
    await page.goto(HOME_PATH)
    await page.keyboard.press('Tab')
    await expect(page.locator('a[data-skip-link]')).toBeFocused()
  })

  test('mọi vùng bấm trong header và footer đạt tối thiểu 44x44px', async ({ page }) => {
    for (const width of [360, 375, 768, 1280]) {
      await openAt(page, width)

      const hamburger = page.locator('header button[data-hamburger]')
      const hasHamburger = await hamburger.isVisible()
      if (hasHamburger) await hamburger.click()

      const dropdowns = MAIN_NAV.filter((item) => item.children)
      // Nút mở mục con chỉ hiện ở nơi không có chuột, nên đếm theo thực tế của thiết bị này.
      const hasToggles = await page.locator(`header nav button[data-submenu-toggle="${dropdowns[0].href}"]`).isVisible()

      // Vùng bấm luôn hiện: logo, tìm kiếm, bảy mục, cùng ba gạch và ba nút mở mục con nếu có.
      const header = await visibleTargets(page.locator('header'))
      const expectedHeader =
        2 + MAIN_NAV.length + (hasHamburger ? 1 : 0) + (hasToggles ? dropdowns.length : 0)
      expect(header.length, `${width}px: số vùng bấm đo được ở header`).toBe(expectedHeader)

      // Mỗi menu xổ xuống mở riêng rồi đo riêng: chỉ một menu mở cùng lúc, nên đo gộp sẽ bỏ sót.
      const submenu: typeof header = []
      for (const item of dropdowns) {
        await openSubmenuByKeyboard(page, item.href)
        const panel = page.locator(`header nav ul[data-submenu="${item.href}"]`)
        await expect(panel).toBeVisible()
        submenu.push(...(await visibleTargets(panel)))
      }
      const expectedSubmenu = MAIN_NAV.reduce((total, item) => total + (item.children?.length ?? 0), 0)
      expect(submenu.length, `${width}px: số mục con đo được`).toBe(expectedSubmenu)

      const footer = await visibleTargets(page.locator('footer'))
      expect(footer.length, `${width}px: số vùng bấm đo được ở footer`).toBeGreaterThanOrEqual(MAIN_NAV.length)

      for (const target of [...header, ...submenu, ...footer]) {
        expect(target.height, `${width}px: cao của "${target.name}"`).toBeGreaterThanOrEqual(MIN_TARGET)
        expect(target.width, `${width}px: rộng của "${target.name}"`).toBeGreaterThanOrEqual(MIN_TARGET)
      }
    }
  })

  test('footer có bốn cột và dòng bản quyền ở dưới cùng', async ({ page }) => {
    await openAt(page, 1280, 900)
    const footer = page.locator('footer')
    const columns = footer.locator('[data-footer-column]')
    await expect(columns).toHaveCount(4)
    await expect(columns.nth(0)).toContainText(vi.site.name)
    await expect(columns.nth(1)).toContainText(vi.footer.quickLinks)
    await expect(columns.nth(2)).toContainText(vi.footer.contactHeading)
    await expect(columns.nth(3)).toContainText(vi.footer.socialHeading)
    await expect(columns.nth(1).locator('a')).toHaveCount(MAIN_NAV.length)

    // Bốn cột nằm cạnh nhau trên máy tính.
    const boxes = await Promise.all([0, 1, 2, 3].map((i) => boxOf(columns.nth(i))))
    for (let i = 1; i < 4; i += 1) expect(boxes[i]!.x).toBeGreaterThan(boxes[i - 1]!.x)

    const copyright = footer.locator('[data-copyright]')
    await expect(copyright).not.toBeEmpty()
    const copyrightBox = await boxOf(copyright)
    for (const box of boxes) {
      expect(copyrightBox!.y, 'dòng bản quyền nằm dưới cả bốn cột').toBeGreaterThanOrEqual(box!.y + box!.height - 1)
    }
  })

  test('footer dùng nền primary-dark và chữ trắng', async ({ page }) => {
    await page.goto(HOME_PATH)
    const footer = page.locator('footer')
    // --vbn-primary-dark = #0F467A, chữ trắng để đạt tương phản 4.5:1 trên nền màu chính.
    await expect(footer).toHaveCSS('background-color', 'rgb(15, 70, 122)')
    await expect(footer).toHaveCSS('color', 'rgb(255, 255, 255)')
    for (const link of await footer.locator('a').all()) {
      await expect(link).toHaveCSS('color', 'rgb(255, 255, 255)')
    }
  })

  test('breadcrumb không hiện ở trang chủ', async ({ page }) => {
    await page.goto(HOME_PATH)
    await expect(page.locator(`nav[aria-label="${vi.breadcrumb.label}"]`)).toHaveCount(0)
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0)
  })

  test('ảnh bìa trang cao 280px trên máy tính và 180px trên điện thoại, breadcrumb chữ 14px', async ({ page }) => {
    await page.goto(HOME_PATH)
    // Chưa trang nào dùng hai thành phần này (các task sau mới dựng trang), nên đo chính CSS đang chạy
    // trên đúng lớp mà thành phần dùng.
    await page.evaluate(() => {
      const hero = document.createElement('section')
      hero.className = 'vbn-page-hero'
      hero.id = 'do-anh-bia'
      const crumb = document.createElement('nav')
      crumb.className = 'vbn-breadcrumb'
      crumb.id = 'do-breadcrumb'
      crumb.textContent = 'x'
      document.querySelector('main')?.append(hero, crumb)
    })

    const hero = page.locator('#do-anh-bia')
    await page.setViewportSize({ width: 1280, height: 900 })
    expect((await boxOf(hero))!.height, 'máy tính: 280px').toBeCloseTo(280, 0)
    await page.setViewportSize({ width: 360, height: 800 })
    expect((await boxOf(hero))!.height, 'điện thoại: 180px').toBeCloseTo(180, 0)
    await expect(page.locator('#do-breadcrumb')).toHaveCSS('font-size', '14px')
  })

  test('từ 360px không có thanh cuộn ngang', async ({ page }) => {
    for (const width of [360, 375, 414, 768, 992, 1280, 1440]) {
      await openAt(page, width, 800)
      const overflow = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        view: document.documentElement.clientWidth,
      }))
      expect(overflow.doc, `${width}px: không tràn ngang`).toBeLessThanOrEqual(overflow.view + 1)
    }
  })

  test('chỉ preload đúng một file woff2 và font tự chứa, không gọi Google', async ({ page }) => {
    const external: string[] = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') external.push(request.url())
    })
    await page.goto(HOME_PATH)

    const preloads = page.locator('link[rel="preload"][as="font"]')
    await expect(preloads, 'đúng một file woff2 được preload').toHaveCount(1)
    await expect(preloads).toHaveAttribute('href', /\.woff2$/)
    await expect(preloads).toHaveAttribute('type', 'font/woff2')

    expect(external, 'không gọi tài nguyên nhà thứ ba').toEqual([])
    const families = await page.locator('body').evaluate((el) => getComputedStyle(el).fontFamily)
    expect(families.toLowerCase()).toContain('roboto')
  })

  test('toàn bộ chữ cố định của khung là tiếng Việt, không lọt chuỗi khóa i18n', async ({ page }) => {
    await openAt(page, 375, 900)
    await page.locator('header button[data-hamburger]').click()
    const text = await page.locator('body').innerText()
    for (const label of [...MAIN_NAV.map((i) => i.label), vi.footer.quickLinks, vi.footer.contactHeading, vi.footer.socialHeading, vi.skip.toContent]) {
      expect(text, `thiếu chữ "${label}"`).toContain(label)
    }
    expect(text, 'lọt khóa i18n thay vì chữ').not.toMatch(/\b(nav|footer|skip|breadcrumb)\.[a-zA-Z]/)
  })

  test('menu và footer dùng đường dẫn trong routes.ts, không có liên kết chết', async ({ page }) => {
    await openAt(page, 375, 900)
    await page.locator('header button[data-hamburger]').click()
    const allowed = new Set<string>([HOME_PATH, SEARCH_PATH, CONTACT_PATH])
    for (const item of MAIN_NAV) {
      allowed.add(item.href)
      for (const child of item.children ?? []) allowed.add(child.href)
    }
    const hrefs = await page.locator('header a, footer a').evaluateAll((els) =>
      els.map((el) => el.getAttribute('href') ?? ''),
    )
    const internal = hrefs.filter((href) => href.startsWith('/'))
    expect(internal.length).toBeGreaterThan(0)
    for (const href of internal) expect(allowed, `${href} không có trong routes.ts`).toContain(href)
  })
})
