import { describe, expect, test } from 'vitest'
import { slugify } from '../../src/lib/slugify'

describe('slugify', () => {
  test('bỏ dấu tiếng Việt', () => expect(slugify('Hội đồng khoa học')).toBe('hoi-dong-khoa-hoc'))

  test('xử lý đ và Đ', () => {
    expect(slugify('Đối tác')).toBe('doi-tac')
    expect(slugify('đường')).toBe('duong')
  })

  test('bỏ dấu toàn bộ bảng chữ cái tiếng Việt', () => {
    const lower = 'aàáảãạ ăằắẳẵặ âầấẩẫậ eèéẻẽẹ êềếểễệ iìíỉĩị oòóỏõọ ôồốổỗộ ơờớởỡợ uùúủũụ ưừứửữự yỳýỷỹỵ'
    const expected = [...'aaaeeiooouuy'].map((c) => c.repeat(6)).join('-')
    expect(slugify(lower)).toBe(expected)
    expect(slugify(lower.toUpperCase())).toBe(expected)
  })

  test('ánh xạ từng chữ có dấu về chữ gốc', () => {
    const cases: Record<string, string> = {
      ă: 'a', â: 'a', ê: 'e', ô: 'o', ơ: 'o', ư: 'u',
      ằ: 'a', ắ: 'a', ẳ: 'a', ẵ: 'a', ặ: 'a',
      ầ: 'a', ấ: 'a', ẩ: 'a', ẫ: 'a', ậ: 'a',
      ề: 'e', ế: 'e', ể: 'e', ễ: 'e', ệ: 'e',
      ồ: 'o', ố: 'o', ổ: 'o', ỗ: 'o', ộ: 'o',
      ờ: 'o', ớ: 'o', ở: 'o', ỡ: 'o', ợ: 'o',
      ừ: 'u', ứ: 'u', ử: 'u', ữ: 'u', ự: 'u',
      ỳ: 'y', ý: 'y', ỷ: 'y', ỹ: 'y', ỵ: 'y',
      ĩ: 'i', ị: 'i', ũ: 'u', ụ: 'u', ẽ: 'e', ẹ: 'e', õ: 'o', ọ: 'o',
    }
    for (const [input, expected] of Object.entries(cases)) {
      expect(slugify(input), input).toBe(expected)
      expect(slugify(input.toUpperCase()), input.toUpperCase()).toBe(expected)
    }
  })

  test('chuẩn hóa chuỗi viết dạng tổ hợp (NFD) giống dạng dựng sẵn', () => {
    expect(slugify('Hội đồng'.normalize('NFD'))).toBe('hoi-dong')
  })

  test('gộp ký tự lạ thành một gạch ngang và cắt gạch ở hai đầu', () => {
    expect(slugify('  Nghiên cứu -- Phật học: tập 1!  ')).toBe('nghien-cuu-phat-hoc-tap-1')
  })

  test('tiêu đề chỉ gồm dấu câu cho slug không rỗng', () => expect(slugify('!!!')).toMatch(/^[a-z0-9-]+$/))

  test('chuỗi rỗng và chữ Hán cũng cho slug hợp lệ dạng muc-', () => {
    expect(slugify('')).toMatch(/^muc-[a-z0-9]{6}$/)
    expect(slugify('般若研究院')).toMatch(/^muc-[a-z0-9]{6}$/)
  })

  test('hai lần gọi với đầu vào rỗng không trùng nhau', () => {
    expect(slugify('!!!')).not.toBe(slugify('!!!'))
  })

  test('giới hạn độ dài và không để gạch ở cuối', () => {
    const slug = slugify('a '.repeat(200))
    expect(slug.length).toBeLessThanOrEqual(96)
    expect(slug.endsWith('-')).toBe(false)
  })
})
