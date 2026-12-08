import type { CollectionAfterChangeHook } from 'payload'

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
 * Làm mới chỉ là việc phụ: lỗi (ví dụ chạy từ tập lệnh hay tác vụ nền, nơi Next không có ngữ cảnh) được ghi log chứ không làm hỏng việc lưu.
 * Truyền `context: { disableRevalidate: true }` vào lệnh ghi để bỏ qua hẳn.
 */
export function revalidateFor(paths: (doc: unknown) => string[]): CollectionAfterChangeHook {
  return async ({ doc, previousDoc, req }) => {
    if (req.context?.disableRevalidate) return doc

    const targets = new Set<string>()
    if (doc?._status === 'published') for (const path of paths(doc)) targets.add(path)
    if (previousDoc?._status === 'published' && doc?._status !== 'published') for (const path of paths(previousDoc)) targets.add(path)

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
