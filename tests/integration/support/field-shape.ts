import type { SanitizedCollectionConfig } from 'payload'

export type Shape = { type: string; localized: boolean; required: boolean; relationTo?: string | string[] }

const SYSTEM = ['id', 'createdAt', 'updatedAt', '_status', 'slugLocked']

/** Hình dạng từng ô cấp cao nhất: kiểu, có localized không, có bắt buộc không, trỏ tới đâu. Nhóm đặt tên như `seo` là một ô duy nhất. */
export function shapesOf(config: SanitizedCollectionConfig): Record<string, Shape> {
  const result: Record<string, Shape> = {}
  for (const field of config.flattenedFields) {
    if (SYSTEM.includes(field.name)) continue
    const relationTo = (field as { relationTo?: string | string[] }).relationTo
    result[field.name] = {
      type: field.type,
      localized: Boolean((field as { localized?: boolean }).localized),
      required: Boolean((field as { required?: boolean }).required),
      ...(relationTo ? { relationTo } : {}),
    }
  }
  return result
}

export const shape = (type: string, o: { localized?: boolean; required?: boolean; relationTo?: string | string[] } = {}): Shape => ({
  type,
  localized: o.localized ?? false,
  required: o.required ?? false,
  ...(o.relationTo ? { relationTo: o.relationTo } : {}),
})
