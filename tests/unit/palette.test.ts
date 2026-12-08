import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { expect, test } from 'vitest'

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
