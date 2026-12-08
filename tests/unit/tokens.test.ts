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
  const match = css.match(new RegExp(`${name}:\s*([^;]+);`))
  if (!match) throw new Error(`tokens.css thiếu biến ${name}`)
  return match[1].trim()
}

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
    const pairs: [string, string][] = [
      [c.text, c.bg],
      [c.textMuted, c.bg],
      [c.primary, c.bg],
      [c.bg, c.primary],
      [c.bg, c.primaryDark],
      [c.link, c.bg],
    ]
    for (const [fg, bg] of pairs) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('hàm tương phản đúng với giá trị chuẩn của WCAG', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2)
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
