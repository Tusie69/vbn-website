import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { expect, test } from 'vitest'
import { tokens } from '../../src/lib/design/tokens'

const entry = join(__dirname, '../../src/styles/globals.css')

async function compile(classes: string): Promise<string> {
  const source = `${readFileSync(entry, 'utf8')}\n@source inline("${classes}");`
  const result = await postcss([tailwind()]).process(source, { from: entry })
  return result.css
}

test('chỉ còn màu --vbn-*: tiện ích của bảng màu mặc định không được sinh ra', async () => {
  const css = await compile('bg-primary text-bg bg-blue-600 text-red-500 bg-white text-black')
  expect(css).toContain('.bg-primary')
  expect(css).toContain('.text-bg')
  for (const dead of ['.bg-blue-600', '.text-red-500', '.bg-white', '.text-black']) {
    expect(css).not.toContain(dead)
  }
})

const kebab = (key: string) => key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)

function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.:]/g, '\\$&')
  const match = css.match(new RegExp(String.raw`${escaped}\s*\{([^}]*)\}`))
  if (!match) throw new Error(`không sinh ra ${selector}`)
  return match[1]
}

test('mỗi màu sinh đúng lớp bg-, text-, border- trỏ về --vbn-* cùng tên', async () => {
  const names = Object.keys(tokens.colors).map(kebab)
  const css = await compile(names.flatMap((n) => [`bg-${n}`, `text-${n}`, `border-${n}`]).join(' '))
  for (const n of names) {
    expect(rule(css, `.bg-${n}`)).toContain(`background-color: var(--vbn-${n})`)
    expect(rule(css, `.text-${n}`)).toContain(`color: var(--vbn-${n})`)
    expect(rule(css, `.border-${n}`)).toContain(`border-color: var(--vbn-${n})`)
  }
})

test('mỗi bậc cỡ chữ sinh font-size, line-height và font-weight', async () => {
  const css = await compile('text-banner text-page-title text-section-title text-card-title text-body text-caption')
  for (const [key, size] of Object.entries(tokens.fontSizes)) {
    const body = rule(css, `.text-${kebab(key)}`)
    expect(body).toContain(`font-size: var(--text-${kebab(key)})`)
    expect(body).toContain(`--text-${kebab(key)}--line-height`)
    expect(body).toContain(`--text-${kebab(key)}--font-weight`)
    expect(css).toContain(`--text-${kebab(key)}--font-weight: ${size.weight}`)
  }
})
