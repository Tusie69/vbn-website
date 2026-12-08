/**
 * Đường dẫn công khai theo bảng đường dẫn mục 4 đặc tả — một nơi duy nhất.
 *
 * Cả hai phía nhập từ đây: collection dùng để làm mới trang sau khi lưu, còn trang Next dùng để dựng
 * route và liên kết. Không gõ lại chuỗi đường dẫn ở bất cứ chỗ nào khác: chính việc mỗi bên tự gõ một
 * chuỗi đã để lọt một đợt đường dẫn sai, nơi hook làm mới một địa chỉ không tồn tại trong khi trang
 * thật vẫn trả bản cũ.
 */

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
