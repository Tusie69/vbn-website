import { describe, expect, test } from 'vitest'
import {
  JOURNAL_PATH,
  MEMBERS_PATH,
  PARTNERS_PATH,
  PRODUCTS_PATH,
  PUBLICATIONS_PATH,
  journalArticlePath,
  journalIssuePath,
  memberPath,
} from '../../src/lib/routes'

describe('đường dẫn công khai', () => {
  test('năm đường dẫn đúng nguyên văn bảng đường dẫn mục 4', () => {
    expect({ JOURNAL_PATH, PUBLICATIONS_PATH, MEMBERS_PATH, PARTNERS_PATH, PRODUCTS_PATH }).toEqual({
      JOURNAL_PATH: '/an-pham/tap-san',
      PUBLICATIONS_PATH: '/an-pham/sach-ky-yeu',
      MEMBERS_PATH: '/gioi-thieu/hoi-dong-khoa-hoc',
      PARTNERS_PATH: '/gioi-thieu/doi-tac',
      PRODUCTS_PATH: '/san-pham',
    })
  })

  test('trang một số nằm dưới trang danh sách Tập san', () => {
    expect(journalIssuePath('so-1-2024')).toBe('/an-pham/tap-san/so-1-2024')
  })

  test('trang một bài nằm dưới trang của số, không phải một nhánh riêng', () => {
    expect(journalArticlePath('so-1-2024', 'bai-mo-dau')).toBe('/an-pham/tap-san/so-1-2024/bai-mo-dau')
  })

  test('trang một thành viên nằm dưới trang Hội đồng khoa học', () => {
    expect(memberPath('gs-ts-nguyen-van-a')).toBe('/gioi-thieu/hoi-dong-khoa-hoc/gs-ts-nguyen-van-a')
  })
})
