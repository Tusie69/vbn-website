import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { tokens } from '../../src/lib/design/tokens'

const css = readFileSync(join(__dirname, '../../src/styles/tokens.css'), 'utf8')

function channel(value: number): number {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function cssVar(name: string): string {
  const match = css.match(new RegExp(String.raw`(?:^|[\s;{])${name}:\s*([^;]+);`))
  if (!match) throw new Error(`tokens.css thiếu biến ${name}`)
  return match[1].trim()
}

function cssNames(prefix: string): string[] {
  const names = [...css.matchAll(new RegExp(String.raw`(?:^|[\s;{])(${prefix}[a-z0-9-]*)\s*:`, 'g'))].map((m) => m[1])
  return names.filter((n) => !n.includes('--line-height') && !n.includes('--font-weight')).sort()
}

const kebab = (key: string) => key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)

const expectedColors = {
  primary: '#135DA3',
  primaryDark: '#0F467A',
  navy: '#284080',
  blueLight: '#0868B0',
  link: '#1E73BE',
  accent: '#A51F24',
  bg: '#FFFFFF',
  bgAlt: '#F1F1F1',
  text: '#0A0A0A',
  textMuted: '#5A5A5A',
  border: '#E0E0E0',
}

const cssName = (key: string) => `--vbn-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`

describe('màu', () => {
  test('11 biến màu đúng mã trong Global Constraints', () => {
    expect(tokens.colors).toEqual(expectedColors)
    for (const [key, hex] of Object.entries(expectedColors)) {
      expect(cssVar(cssName(key)).toUpperCase()).toBe(hex)
    }
  })

  test('không token nào mang mã #FB631A', () => {
    expect(JSON.stringify(tokens).toUpperCase()).not.toContain('FB631A')
    expect(css.toUpperCase()).not.toContain('FB631A')
  })

  test('mọi cặp chữ trên nền đạt tương phản từ 4.5:1', () => {
    const c = tokens.colors
    const texts = [c.text, c.textMuted, c.primary, c.primaryDark, c.navy, c.blueLight, c.link, c.accent]
    const pairs: [string, string][] = []
    for (const fg of texts) {
      pairs.push([fg, c.bg])
      // link chỉ dùng trên bg: trên bgAlt chỉ đạt 4.37:1 (xem test bên dưới)
      if (fg !== c.link) pairs.push([fg, c.bgAlt])
    }
    pairs.push([c.bg, c.primary], [c.bg, c.primaryDark], [c.bg, c.accent])
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('link không đạt 4.5:1 trên bgAlt, nên trên bgAlt dùng primary', () => {
    const c = tokens.colors
    expect(contrast(c.link, c.bgAlt)).toBeLessThan(4.5)
    expect(contrast(c.primary, c.bgAlt)).toBeGreaterThanOrEqual(4.5)
  })

  test('hàm tương phản đúng với giá trị chuẩn của WCAG', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2)
  })
})

describe('tokens.css không có token thừa hay thiếu so với tokens.ts', () => {
  test('--vbn-*', () => {
    expect(cssNames('--vbn-')).toEqual(Object.keys(tokens.colors).map((k) => `--vbn-${kebab(k)}`).sort())
  })

  test('--spacing-*', () => {
    expect(cssNames('--spacing-')).toEqual(Object.keys(tokens.spacing).map((k) => `--spacing-${k}`).sort())
  })

  test('--breakpoint-*', () => {
    expect(cssNames('--breakpoint-').filter((n) => n !== '--breakpoint-')).toEqual(
      Object.keys(tokens.breakpoints).map((k) => `--breakpoint-${k}`).sort(),
    )
  })

  test('--layout-*', () => {
    const l = tokens.layout
    const expected = [
      '--layout-container',
      '--layout-margin-desktop',
      '--layout-margin-mobile',
      '--layout-columns',
      '--layout-gutter',
      '--layout-section-gap-desktop',
      '--layout-section-gap-mobile',
      '--layout-margin',
      '--layout-section-gap',
    ].sort()
    expect(Object.keys(l)).toEqual(['containerMax', 'margin', 'columns', 'gutter', 'sectionGap'])
    expect([...new Set(cssNames('--layout-'))]).toEqual(expected)
  })

  test('ánh xạ --color-* trỏ đúng --vbn-* cùng tên', () => {
    const mapped = [...css.matchAll(/(--color-[a-z-]+):\s*var\((--vbn-[a-z-]+)\)/g)].map((m) => [m[1], m[2]])
    expect(mapped.sort()).toEqual(
      Object.keys(tokens.colors)
        .map((k) => [`--color-${kebab(k)}`, `--vbn-${kebab(k)}`])
        .sort(),
    )
  })

  test('hai biến bố cục đổi giá trị đúng tại breakpoint sm', () => {
    expect(css).toContain(`@media (min-width: ${tokens.breakpoints.sm}px)`)
    expect(css).toMatch(/--layout-margin:\s*var\(--layout-margin-mobile\)/)
    expect(css).toMatch(/--layout-section-gap:\s*var\(--layout-section-gap-mobile\)/)
    const media = css.slice(css.indexOf('@media'))
    expect(media).toMatch(/--layout-margin:\s*var\(--layout-margin-desktop\)/)
    expect(media).toMatch(/--layout-section-gap:\s*var\(--layout-section-gap-desktop\)/)
  })
})

describe('khoảng cách và điểm ngắt', () => {
  test('thang khoảng cách chỉ gồm bội số của 8', () => {
    const values = Object.values(tokens.spacing)
    expect(values.length).toBeGreaterThan(0)
    for (const v of values) expect(v % 8).toBe(0)
    for (const [key, v] of Object.entries(tokens.spacing)) {
      expect(cssVar(`--spacing-${key}`)).toBe(`${v}px`)
    }
  })

  test('điểm ngắt 1200, 992, 768, 480 khớp tokens.css', () => {
    expect(Object.values(tokens.breakpoints).sort((a, b) => a - b)).toEqual([480, 768, 992, 1200])
    for (const [key, v] of Object.entries(tokens.breakpoints)) {
      expect(cssVar(`--breakpoint-${key}`)).toBe(`${v}px`)
    }
  })
})

describe('bố cục', () => {
  test('số đo bố cục trong tokens.css khớp tokens.ts', () => {
    const l = tokens.layout
    expect(l).toEqual({
      containerMax: 1200,
      margin: { desktop: 24, mobile: 16 },
      columns: 12,
      gutter: 24,
      sectionGap: { desktop: 80, mobile: 48 },
    })
    expect(cssVar('--layout-container')).toBe(`${l.containerMax}px`)
    expect(cssVar('--layout-margin-desktop')).toBe(`${l.margin.desktop}px`)
    expect(cssVar('--layout-margin-mobile')).toBe(`${l.margin.mobile}px`)
    expect(cssVar('--layout-columns')).toBe(String(l.columns))
    expect(cssVar('--layout-gutter')).toBe(`${l.gutter}px`)
    expect(cssVar('--layout-section-gap-desktop')).toBe(`${l.sectionGap.desktop}px`)
    expect(cssVar('--layout-section-gap-mobile')).toBe(`${l.sectionGap.mobile}px`)
  })

  test('khoảng cách bố cục đều là bội số của 8', () => {
    const l = tokens.layout
    for (const v of [l.margin.desktop, l.margin.mobile, l.gutter, l.sectionGap.desktop, l.sectionGap.mobile]) {
      expect(v % 8).toBe(0)
    }
  })
})

describe('cỡ chữ', () => {
  const expected = {
    banner: [48, 30, 700, 1.25],
    pageTitle: [36, 26, 700, 1.25],
    sectionTitle: [28, 22, 600, 1.25],
    cardTitle: [18, 17, 600, 1.25],
    body: [17, 16, 400, 1.6],
    caption: [14, 14, 400, 1.6],
  } as const

  const cssKey = (k: string) => k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)

  test('sáu bậc cỡ chữ có đủ cỡ máy tính và cỡ điện thoại', () => {
    expect(Object.keys(tokens.fontSizes)).toEqual(Object.keys(expected))
    for (const [key, [desktop, mobile, weight, lineHeight]] of Object.entries(expected)) {
      expect(tokens.fontSizes[key as keyof typeof expected]).toEqual({ desktop, mobile, weight, lineHeight })
    }
  })

  test('clamp() trong tokens.css chạm đúng cỡ điện thoại ở 360px và cỡ máy tính ở 1200px', () => {
    for (const [key, [desktop, mobile, weight, lineHeight]] of Object.entries(expected)) {
      const name = `--text-${cssKey(key)}`
      const value = cssVar(name)
      if (desktop === mobile) {
        expect(value).toBe(`${desktop}px`)
      } else {
        expect(value).toBe(
          `clamp(${mobile}px, calc(${mobile}px + ${desktop - mobile} * (100vw - 360px) / 840), ${desktop}px)`,
        )
      }
      expect(cssVar(`${name}--line-height`)).toBe(String(lineHeight))
      expect(cssVar(`${name}--font-weight`)).toBe(String(weight))
    }
    expect(1200 - 360).toBe(840)
  })

  test('một dòng trong bài viết rộng tối đa 720px', () => {
    expect(tokens.proseMaxWidth).toBe(720)
    expect(cssVar('--container-prose')).toBe('720px')
  })
})
