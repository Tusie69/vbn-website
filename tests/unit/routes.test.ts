import { describe, expect, test } from 'vitest'
import {
  ABOUT_PATH,
  ACHIEVEMENTS_PATH,
  CONTACT_PATH,
  DATA_POLICY_PATH,
  FAQ_PATH,
  GALLERY_PATH,
  HISTORY_PATH,
  HOME_PATH,
  JOURNAL_PATH,
  MEMBERS_PATH,
  NEWS_PATH,
  PARTNERS_PATH,
  PRODUCTS_PATH,
  PUBLICATIONS_HUB_PATH,
  PUBLICATIONS_PATH,
  SEARCH_PATH,
  SUBMISSIONS_PATH,
  THANK_YOU_PATH,
  VISION_PATH,
  achievementPath,
  albumPath,
  journalArticlePath,
  journalIssuePath,
  memberPath,
  newsCategoryPath,
  postPath,
} from '../../src/lib/routes'

describe('đường dẫn công khai', () => {
  test('mọi đường dẫn cố định đúng nguyên văn bảng đường dẫn mục 4', () => {
    expect({
      HOME_PATH,
      ABOUT_PATH,
      VISION_PATH,
      HISTORY_PATH,
      MEMBERS_PATH,
      PARTNERS_PATH,
      ACHIEVEMENTS_PATH,
      PUBLICATIONS_HUB_PATH,
      JOURNAL_PATH,
      PUBLICATIONS_PATH,
      SUBMISSIONS_PATH,
      PRODUCTS_PATH,
      NEWS_PATH,
      GALLERY_PATH,
      CONTACT_PATH,
      FAQ_PATH,
      SEARCH_PATH,
      DATA_POLICY_PATH,
      THANK_YOU_PATH,
    }).toEqual({
      HOME_PATH: '/',
      ABOUT_PATH: '/gioi-thieu',
      VISION_PATH: '/gioi-thieu/tam-nhin-su-menh',
      HISTORY_PATH: '/gioi-thieu/lich-su',
      MEMBERS_PATH: '/gioi-thieu/hoi-dong-khoa-hoc',
      PARTNERS_PATH: '/gioi-thieu/doi-tac',
      ACHIEVEMENTS_PATH: '/thanh-tuu',
      PUBLICATIONS_HUB_PATH: '/an-pham',
      JOURNAL_PATH: '/an-pham/tap-san',
      PUBLICATIONS_PATH: '/an-pham/sach-ky-yeu',
      SUBMISSIONS_PATH: '/an-pham/gui-bai',
      PRODUCTS_PATH: '/san-pham',
      NEWS_PATH: '/tin-tuc',
      GALLERY_PATH: '/thu-vien',
      CONTACT_PATH: '/lien-he',
      FAQ_PATH: '/lien-he/cau-hoi-thuong-gap',
      SEARCH_PATH: '/tim-kiem',
      DATA_POLICY_PATH: '/chinh-sach-du-lieu',
      THANK_YOU_PATH: '/cam-on',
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

  test('trang một thành tựu, một tin, một chuyên mục tin và một album', () => {
    expect(achievementPath('thanh-tuu-thu')).toBe('/thanh-tuu/thanh-tuu-thu')
    expect(postPath('tin-thu')).toBe('/tin-tuc/tin-thu')
    expect(newsCategoryPath('su-kien-vbn')).toBe('/tin-tuc/su-kien-vbn')
    expect(albumPath('album-thu')).toBe('/thu-vien/album-thu')
  })
})
