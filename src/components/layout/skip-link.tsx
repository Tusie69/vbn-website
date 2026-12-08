import vi from '../../i18n/vi.json' with { type: 'json' }

/** Id của thẻ `main` trong layout. Liên kết bỏ qua menu và thuộc tính neo dùng chung hằng số này. */
export const MAIN_CONTENT_ID = 'noi-dung-chinh'

/**
 * Liên kết bỏ qua menu (đặc tả mục 7). Là phần tử nhận tiêu điểm đầu tiên của trang: ẩn khỏi mắt
 * thường nhưng không ẩn khỏi bàn phím, nên bấm Tab lần đầu là nó hiện ra.
 */
export function SkipLink() {
  return (
    <a className="vbn-skip-link" data-skip-link href={`#${MAIN_CONTENT_ID}`}>
      {vi.skip.toContent}
    </a>
  )
}
