import { META_DESCRIPTION_MAX, META_TITLE_MAX } from '../fields/seo'

type SeoSource = {
  title?: string | null
  excerpt?: string | null
  seo?: { metaTitle?: string | null; metaDescription?: string | null; ogImage?: unknown } | null
}

export type EffectiveSeo = {
  title: string
  description: string
  /** Ảnh người đăng chọn (id hoặc đối tượng media); undefined thì nơi gọi tự chọn ảnh mặc định. */
  ogImage: unknown
}

function clean(value: string | null | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max)
}

/**
 * Giá trị SEO dùng khi xuất trang. Ô để trống thì lấy từ tiêu đề và trích dẫn;
 * không ghi ngược vào database nên đổi tiêu đề thì giá trị suy ra đổi theo.
 */
export function resolveSeo(doc: SeoSource): EffectiveSeo {
  return {
    title: clean(doc.seo?.metaTitle, META_TITLE_MAX) || clean(doc.title, META_TITLE_MAX),
    description: clean(doc.seo?.metaDescription, META_DESCRIPTION_MAX) || clean(doc.excerpt, META_DESCRIPTION_MAX),
    ogImage: doc.seo?.ogImage ?? undefined,
  }
}
