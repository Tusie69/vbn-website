/**
 * Đường dẫn công khai theo bảng đường dẫn mục 4 đặc tả — một nơi duy nhất.
 *
 * Cả hai phía nhập từ đây: collection dùng để làm mới trang sau khi lưu, còn trang Next dùng để dựng
 * route và liên kết. Không gõ lại chuỗi đường dẫn ở bất cứ chỗ nào khác: chính việc mỗi bên tự gõ một
 * chuỗi đã để lọt một đợt đường dẫn sai, nơi hook làm mới một địa chỉ không tồn tại trong khi trang
 * thật vẫn trả bản cũ.
 */

/** Trang chủ. */
export const HOME_PATH = '/'

/** Trang Giới thiệu. */
export const ABOUT_PATH = '/gioi-thieu'

/** Trang Tầm nhìn và sứ mệnh. */
export const VISION_PATH = '/gioi-thieu/tam-nhin-su-menh'

/** Trang Lịch sử. */
export const HISTORY_PATH = '/gioi-thieu/lich-su'

/** Danh sách Thành tựu. Trang một thành tựu nằm dưới đường dẫn này. */
export const ACHIEVEMENTS_PATH = '/thanh-tuu'

/** Trang gốc của nhóm Ấn phẩm. */
export const PUBLICATIONS_HUB_PATH = '/an-pham'

/** Trang Gửi bài. */
export const SUBMISSIONS_PATH = '/an-pham/gui-bai'

/** Danh sách Tin tức. Chuyên mục và trang một tin đều nằm dưới đường dẫn này. */
export const NEWS_PATH = '/tin-tuc'

/** Danh sách Thư viện. Trang một album nằm dưới đường dẫn này. */
export const GALLERY_PATH = '/thu-vien'

/** Trang Liên hệ. */
export const CONTACT_PATH = '/lien-he'

/** Trang Câu hỏi thường gặp. */
export const FAQ_PATH = '/lien-he/cau-hoi-thuong-gap'

/** Trang Tìm kiếm. */
export const SEARCH_PATH = '/tim-kiem'

/** Trang cảm ơn sau khi gửi form (mục 5.8 đặc tả yêu cầu, bảng mục 4 không gán đường dẫn). */
export const THANK_YOU_PATH = '/cam-on'

/** Trang Chính sách dữ liệu. */
export const DATA_POLICY_PATH = '/chinh-sach-du-lieu'

/** Danh sách số Tập san. Trang một số và trang một bài nằm dưới đường dẫn này. */
export const JOURNAL_PATH = '/an-pham/tap-san'

/** Lưới sách, kỷ yếu và báo cáo. */
export const PUBLICATIONS_PATH = '/an-pham/sach-ky-yeu'

/** Trang Hội đồng khoa học. Trang một thành viên nằm dưới đường dẫn này. */
export const MEMBERS_PATH = '/gioi-thieu/hoi-dong-khoa-hoc'

/** Trang Đối tác. */
export const PARTNERS_PATH = '/gioi-thieu/doi-tac'

/** Trang Sản phẩm. */
export const PRODUCTS_PATH = '/san-pham'

/** Trang của một số Tập san. */
export const journalIssuePath = (issueSlug: string): string => `${JOURNAL_PATH}/${issueSlug}`

/** Trang của một bài Tập san: nằm dưới đường dẫn của số chứa nó, không phải một nhánh riêng. */
export const journalArticlePath = (issueSlug: string, articleSlug: string): string =>
  `${JOURNAL_PATH}/${issueSlug}/${articleSlug}`

/** Trang của một thành viên Hội đồng. */
export const memberPath = (slug: string): string => `${MEMBERS_PATH}/${slug}`

/** Trang của một thành tựu. */
export const achievementPath = (slug: string): string => `${ACHIEVEMENTS_PATH}/${slug}`

/** Trang của một tin. Cùng cấp với trang chuyên mục tin, nên slug tin không được trùng mã chuyên mục. */
export const postPath = (slug: string): string => `${NEWS_PATH}/${slug}`

/** Trang một chuyên mục tin, ví dụ Sự kiện của Viện. */
export const newsCategoryPath = (category: string): string => `${NEWS_PATH}/${category}`

/** Trang của một album. */
export const albumPath = (slug: string): string => `${GALLERY_PATH}/${slug}`
