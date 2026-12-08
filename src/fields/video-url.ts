import type { Field } from 'payload'

/** Chỉ nhận đường dẫn http hoặc https, để không lưu những chuỗi như javascript: vào trang công khai. */
export function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

/** Ô đường dẫn video (YouTube, Vimeo hoặc nơi khác). Không bắt buộc; có nhập thì phải là URL hợp lệ. */
export function videoUrlField(label: string): Field {
  return {
    name: 'videoUrl',
    type: 'text',
    label,
    admin: { description: 'Dán đường dẫn đầy đủ, bắt đầu bằng https://. Để trống nếu không có video.' },
    hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.trim() : value)] },
    validate: (value: unknown) => {
      if (value === undefined || value === null || value === '') return true
      return typeof value === 'string' && isHttpUrl(value.trim()) ? true : 'Đường dẫn video phải bắt đầu bằng http:// hoặc https://.'
    },
  }
}
