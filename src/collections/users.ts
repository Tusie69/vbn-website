import type { CollectionConfig } from 'payload'
import { adminOrSelf, isAdmin, ROLES } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Người dùng', plural: 'Người dùng' },
  admin: { useAsTitle: 'email', description: 'Tài khoản đăng nhập trang quản trị. Chỉ quản trị viên tạo và phân quyền được.' },
  auth: {
    // Nhập sai 5 lần thì khóa 10 phút (lockTime tính bằng mili giây).
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
  },
  access: {
    create: isAdmin,
    read: adminOrSelf,
    update: adminOrSelf,
    delete: isAdmin,
    // Mặc định ai đăng nhập cũng mở khóa được, tức là biên tập viên xóa được giới hạn đăng nhập sai của quản trị viên.
    unlock: isAdmin,
  },
  hooks: {
    beforeValidate: [
      // Hệ thống mới chưa có ai: tài khoản đầu tiên phải là quản trị viên, nếu không không ai phân quyền được.
      async ({ data, operation, req }) => {
        if (operation !== 'create' || !data) return data
        const { totalDocs } = await req.payload.count({ collection: 'users', req })
        return totalDocs === 0 ? { ...data, role: 'admin' } : data
      },
    ],
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      label: 'Vai trò',
      required: true,
      defaultValue: 'editor',
      options: [
        { label: 'Biên tập viên (chỉ đăng bài)', value: ROLES[0] },
        { label: 'Quản trị viên (đổi được cấu hình)', value: ROLES[1] },
      ],
      access: { create: isAdmin, update: isAdmin },
      admin: { description: 'Biên tập viên chỉ đăng và sửa nội dung. Quản trị viên còn đổi được cấu hình và tài khoản.' },
    },
  ],
}
