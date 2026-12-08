import type { Field } from 'payload'
import { isHttpUrl } from './video-url'

type Options = { name: string; label: string; description: string; required?: boolean }

/**
 * Ô đường dẫn ra ngoài website (trang đối tác, nơi mua sách, nút trong trang tĩnh).
 * Chỉ nhận http hoặc https, để không lưu những chuỗi như javascript: vào trang công khai.
 */
export function externalUrlField({ name, label, description, required = false }: Options): Field {
  return {
    name,
    type: 'text',
    label,
    required,
    admin: { description },
    hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
    validate: (value: unknown) => {
      if (value === undefined || value === null || value === '') {
        return required ? `Vui lòng nhập ${label.toLowerCase()}.` : true
      }
      return typeof value === 'string' && isHttpUrl(value) ? true : 'Đường dẫn phải bắt đầu bằng http:// hoặc https://.'
    },
  }
}
