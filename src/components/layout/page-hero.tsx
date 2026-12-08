import type { Media } from '../../payload-types'

export type PageHeroProps = {
  /** Tên trang, đặt giữa ảnh bìa. */
  title: string
  /** Ảnh bìa loại `featured` (16:9, rộng tối thiểu 1200px). Không có thì nền là màu primary-dark. */
  image?: Media | null
}

/** Ba cỡ `featured` mà collection media cắt sẵn, dùng làm srcset để điện thoại không tải ảnh 1200px. */
const FEATURED_SIZES = ['featured-400', 'featured-800', 'featured'] as const

function srcSet(image: Media): string | undefined {
  const entries = FEATURED_SIZES.map((name) => image.sizes?.[name]).filter(
    (size): size is { url?: string | null; width?: number | null } => Boolean(size?.url && size?.width),
  )
  if (entries.length === 0) return undefined
  return entries.map((size) => `${size.url} ${size.width}w`).join(', ')
}

/**
 * Ảnh bìa trang: cao 280px trên máy tính, 180px trên điện thoại, tên trang đặt giữa trên một lớp tối
 * để chữ trắng luôn đọc được (đặc tả mục 3).
 *
 * Ảnh là nội dung chính nhìn thấy đầu tiên của trang, nên tải sớm và khai báo hẳn độ ưu tiên: đặc tả
 * mục 7 đòi nội dung chính hiện trong 2,5 giây trên 4G. Dùng `srcset` từ các cỡ mà collection media đã
 * cắt sẵn chứ không nhờ tầng tối ưu ảnh, để không phải mở cổng cho ảnh ngoài.
 */
export function PageHero({ title, image }: PageHeroProps) {
  return (
    <section className="vbn-page-hero">
      {image?.url ? (
        <>
          <img
            className="vbn-page-hero-image"
            src={image.sizes?.featured?.url ?? image.url}
            srcSet={srcSet(image)}
            sizes="100vw"
            alt={image.alt}
            width={image.width ?? undefined}
            height={image.height ?? undefined}
            fetchPriority="high"
            decoding="async"
          />
          <span className="vbn-page-hero-overlay" aria-hidden="true" />
        </>
      ) : null}
      <h1 className="vbn-page-hero-title vbn-container">{title}</h1>
    </section>
  )
}
