import type { Access, PayloadRequest, Where } from 'payload'

export const ROLES = ['editor', 'admin'] as const
export type Role = (typeof ROLES)[number]

type AccessArgs = { req: Pick<PayloadRequest, 'user'> }

function roleOf(req: AccessArgs['req']): string | undefined {
  const role = (req.user as { role?: unknown } | null)?.role
  return typeof role === 'string' ? role : undefined
}

/** Chỉ quản trị viên: đổi cấu hình, quản lý tài khoản. */
export const isAdmin = ({ req }: AccessArgs): boolean => roleOf(req) === 'admin'

/** Biên tập viên hoặc quản trị viên: đăng và sửa nội dung. Khách và vai trò lạ đều bị từ chối. */
export const isEditorOrAdmin = ({ req }: AccessArgs): boolean => {
  const role = roleOf(req)
  return role === 'editor' || role === 'admin'
}

/**
 * Nhân sự đọc được mọi bản ghi, kể cả bản nháp; khách chỉ đọc được bản đã công bố.
 * Chỉ gắn vào collection bật `versions: { drafts: true }`, vì điều kiện lọc dùng cột `_status`; thiếu thì truy vấn của khách báo lỗi thay vì từ chối gọn.
 * Trả điều kiện lọc thay vì false để trang công khai vẫn đọc được bài đã đăng.
 */
export const publishedOnly = ({ req }: AccessArgs): Where | boolean => {
  if (isEditorOrAdmin({ req })) return true
  return { _status: { equals: 'published' } }
}

/** Tài khoản chỉ thấy và sửa chính mình; quản trị viên thấy và sửa tất cả. */
export const adminOrSelf: Access = ({ req }) => {
  if (isAdmin({ req })) return true
  if (!req.user) return false
  return { id: { equals: req.user.id } }
}
