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
 */
export function revalidateFor(paths: (doc: unknown) => string[]): CollectionAfterChangeHook {
  return async ({ doc, previousDoc }) => {
    const targets = new Set<string>()
    if (doc?._status === 'published') for (const path of paths(doc)) targets.add(path)
    if (previousDoc?._status === 'published' && doc?._status !== 'published') for (const path of paths(previousDoc)) targets.add(path)

    await Promise.all([...targets].map((path) => revalidator(path)))
    return doc
  }
}
