import vi from '@/i18n/vi.json' with { type: 'json' }

/** Trang chủ. Nội dung các khối do task sau dựng; ở đây chỉ còn tiêu đề trang. */
export default function HomePage() {
  return (
    <div className="vbn-container">
      <h1>{vi.site.name}</h1>
    </div>
  )
}
