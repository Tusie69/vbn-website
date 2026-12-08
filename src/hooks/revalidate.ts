import type { CollectionAfterChangeHook, PayloadRequest } from 'payload'

/**
 * Tính danh sách đường dẫn cần làm mới từ một tài liệu.
 * Nhận thêm `req` và được phép trả về Promise, vì có trang nằm dưới đường dẫn của tài liệu khác
 * (trang một bài Tập san nằm dưới đường dẫn của số) nên phải tra quan hệ mới biết đường dẫn.
 */
export type PathsFor = (doc: unknown, req: PayloadRequest) => string[] | Promise<string[]>

export type Revalidator = (path: string) => void | Promise<void>

/** Bản thật: gọi revalidatePath của Next. Nạp muộn để module này vẫn import được ngoài tiến trình Next (test, script). */
const nextRevalidator: Revalidator = async (path) => {
  const { revalidatePath } = await import('next/cache')
  revalidatePath(path)
}

let revalidator: Revalidator = nextRevalidator

/** Chỉ test dùng: thay hàm làm mới trang để kiểm tra đường dẫn được yêu cầu. Trả về hàm khôi phục. */
export function setRevalidator(next: Revalidator): () => void {
  const previous = revalidator
  revalidator = next
  return () => {
    revalidator = previous
  }
}

/**
 * Hook afterChange làm mới các trang tĩnh liên quan khi một tài liệu được công bố, sửa lúc đang công bố, hoặc gỡ về bản nháp.
 * Bản nháp chưa từng công bố không làm mới gì. Quyết định theo `_status`, vì `operation` không phân biệt lưu nháp với công bố.
 *
 * Tính đường dẫn cho cả bản trước khi sửa, không chỉ lúc gỡ xuống: một bản sửa có thể dời tài liệu ra khỏi
 * trang mà nó vừa còn nằm trong (đổi chuyên mục của tin, bỏ một thành viên khỏi danh sách tác giả), và
 * trang cũ đó phải bỏ tài liệu đi. Hai danh sách trùng nhau thì Set lọc trùng.
 *
 * Làm mới chỉ là việc phụ: lỗi (ví dụ chạy từ tập lệnh hay tác vụ nền, nơi Next không có ngữ cảnh) được ghi log chứ không làm hỏng việc lưu.
 * Việc tính đường dẫn cũng được bọc như vậy, vì nó có thể phải tra database.
 * Truyền `context: { disableRevalidate: true }` vào lệnh ghi để bỏ qua hẳn.
 */
export function revalidateFor(paths: PathsFor): CollectionAfterChangeHook {
  return async ({ doc, previousDoc, req }) => {
    if (req.context?.disableRevalidate) return doc

    const targets = new Set<string>()
    const collect = async (source: unknown) => {
      try {
        for (const path of await paths(source, req)) targets.add(path)
      } catch (error) {
        req.payload.logger.error({ err: error }, 'Không tính được đường dẫn cần làm mới sau khi lưu')
      }
    }
    if (doc?._status === 'published') await collect(doc)
    if (previousDoc?._status === 'published') await collect(previousDoc)

    for (const path of targets) {
      try {
        await revalidator(path)
      } catch (error) {
        req.payload.logger.error({ err: error, path }, 'Không làm mới được trang sau khi lưu')
      }
    }
    return doc
  }
}
