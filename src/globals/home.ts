import type { Field, GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '../access'
import { seoField } from '../fields/seo'
import { revalidateGlobalFor } from '../hooks/revalidate'
import { HOME_PATH } from '../lib/routes'

const enabledField: Field = {
  name: 'enabled',
  type: 'checkbox',
  label: 'Hiện section này',
  defaultValue: true,
  admin: { description: 'Tắt thì section biến mất khỏi trang chủ. Section chưa có dữ liệu cũng tự ẩn, không hiện khung rỗng.' },
}

const headingField: Field = { name: 'heading', type: 'text', label: 'Tiêu đề', localized: true }
const introField: Field = { name: 'intro', type: 'textarea', label: 'Dòng dẫn', localized: true }
const ctaLabelField = (description: string): Field => ({
  name: 'ctaLabel',
  type: 'text',
  label: 'Chữ trên nút',
  localized: true,
  admin: { description },
})

/**
 * Một section của trang chủ. Thứ tự các section cố định trong mã, không có ô nào đổi thứ tự:
 * Viện chỉ sửa chữ, bố cục do mục 4 đặc tả giữ.
 */
function section(name: string, label: string, description: string, fields: Field[]): Field {
  return { name, type: 'group', label, admin: { description }, fields: [enabledField, ...fields] }
}

export const Home: GlobalConfig = {
  slug: 'home',
  label: 'Trang chủ',
  // Biên tập viên sửa chữ trang chủ như sửa nội dung; cấu hình cả site thì chỉ quản trị viên (xem site-settings).
  access: { read: () => true, update: isEditorOrAdmin },
  hooks: { afterChange: [revalidateGlobalFor([HOME_PATH])] },
  fields: [
    section('banner', 'Banner', 'Nhập cố định. Nút chính cuộn xuống section Về Viện Bác Nhã, nút phụ cuộn xuống form đăng ký.', [
      { ...headingField, label: 'Tên Viện' },
      { name: 'slogan', type: 'text', label: 'Slogan', localized: true },
      { ...introField, label: 'Câu định vị' },
      {
        name: 'image',
        type: 'upload',
        relationTo: 'media',
        label: 'Ảnh key visual',
        filterOptions: { kind: { equals: 'featured' } },
        admin: { description: 'Chọn ảnh thuộc loại Ảnh đại diện (16:9). Đây là ảnh duy nhất của trang chủ được tải ngay.' },
      },
      ctaLabelField('Nút chính.'),
      { name: 'secondaryCtaLabel', type: 'text', label: 'Chữ trên nút phụ', localized: true },
    ]),
    section('about', 'Về Viện Bác Nhã', 'Nhập cố định. Nút dẫn tới trang Giới thiệu.', [
      headingField,
      { ...introField, label: 'Đoạn giới thiệu' },
      {
        name: 'values',
        type: 'array',
        label: 'Giá trị cốt lõi',
        maxRows: 3,
        admin: { description: 'Tối đa ba thẻ, mỗi thẻ có biểu tượng.' },
        fields: [
          {
            name: 'icon',
            type: 'upload',
            relationTo: 'media',
            label: 'Biểu tượng',
            admin: { description: 'Biểu tượng nhận mọi loại ảnh; nên dùng ảnh vuông, nền trong suốt.' },
          },
          { name: 'title', type: 'text', label: 'Tiêu đề thẻ', required: true, localized: true },
          { name: 'description', type: 'textarea', label: 'Mô tả', localized: true },
        ],
      },
      ctaLabelField('Nút dẫn tới trang Giới thiệu, ví dụ Tìm hiểu thêm.'),
    ]),
    section('activities', 'Lĩnh vực hoạt động', 'Nhập cố định, lưới ba cột tự đánh số. Không có nút.', [
      headingField,
      introField,
      {
        name: 'items',
        type: 'array',
        label: 'Lĩnh vực',
        maxRows: 6,
        admin: { description: 'Tối đa sáu lĩnh vực; số thứ tự tự đánh theo thứ tự ở đây.' },
        fields: [
          { name: 'title', type: 'text', label: 'Tên lĩnh vực', required: true, localized: true },
          { name: 'description', type: 'textarea', label: 'Mô tả', localized: true },
        ],
      },
    ]),
    section('achievements', 'Thành tựu nổi bật', 'Lấy tự động bốn thành tựu mới nhất. Ở đây chỉ chỉnh chữ của section.', [
      headingField,
      introField,
      ctaLabelField('Nút dẫn tới trang Thành tựu.'),
    ]),
    section('products', 'Sản phẩm học thuật', 'Lấy tự động ba thẻ Đào tạo, Xuất bản, Hợp tác giáo dục. Mỗi thẻ dẫn tới trang Sản phẩm, không có nút riêng.', [
      headingField,
      introField,
    ]),
    section('publications', 'Ấn phẩm mới', 'Lấy tự động bốn ấn phẩm mới nhất. Ở đây chỉ chỉnh chữ của section.', [
      headingField,
      introField,
      ctaLabelField('Nút dẫn tới trang Ấn phẩm.'),
    ]),
    section('news', 'Tin tức', 'Lấy tự động một bài nổi bật và ba bài gần nhất.', [
      headingField,
      introField,
      ctaLabelField('Nút dẫn tới trang Tin tức.'),
      {
        name: 'featuredPost',
        type: 'relationship',
        relationTo: 'posts',
        label: 'Bài nổi bật',
        filterOptions: { _status: { equals: 'published' } },
        admin: { description: 'Chọn một bài đã công bố để đặt ảnh lớn bên trái. Để trống thì lấy tin mới nhất được đánh dấu nổi bật.' },
      },
    ]),
    section('partners', 'Kết nối chuyên môn', 'Lấy tự động logo đối tác. Ở đây chỉ chỉnh chữ của section.', [
      headingField,
      { ...introField, label: 'Câu dẫn' },
      ctaLabelField('Nút dẫn tới trang Đối tác.'),
    ]),
    section('gallery', 'Thư viện', 'Lấy tự động sáu ảnh gần nhất. Ở đây chỉ chỉnh chữ của section.', [
      headingField,
      introField,
      ctaLabelField('Nút dẫn tới trang Thư viện.'),
    ]),
    section('newsletter', 'Đăng ký nhận bản tin', 'Nền màu chính. Các ô họ tên, email, đơn vị công tác cố định; ở đây chỉ chỉnh chữ.', [
      headingField,
      introField,
      { name: 'consentLabel', type: 'textarea', label: 'Chữ bên ô đồng ý', localized: true },
      ctaLabelField('Nút gửi.'),
      { name: 'thankYouMessage', type: 'textarea', label: 'Lời cảm ơn', localized: true, admin: { description: 'Hiện ngay tại chỗ sau khi gửi thành công.' } },
    ]),
    seoField(),
  ],
}
