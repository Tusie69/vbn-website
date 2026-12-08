# Đặc tả front-end — Website Viện Nghiên cứu Ứng dụng Ngôn ngữ Bác Nhã

Tài liệu bàn giao phần front-end cho người thực hiện bên ngoài.
Ngày: 08/12/2026. Trạng thái: tầng dữ liệu đã xong, giao diện chưa dựng.

Tài liệu này **thay cho** việc đọc lại đặc tả gốc để lấy số liệu: mọi giá trị
cần dùng đã được trích vào đây nguyên văn. Đặc tả gốc
(`Đặc tả website Viện Bác Nhã.pdf`) vẫn là thẩm quyền cuối cùng nếu có mâu thuẫn.

---

## 1. Việc cần làm, nói ngắn

Dựng toàn bộ giao diện công khai của website: khung trang, thành phần dùng chung,
trang chủ mười section, bảy trang con và các trang hệ thống. Dữ liệu đã có sẵn
trong CMS kèm API; không phải làm backend, không phải thiết kế lại mô hình nội dung.

Ba mục tiêu của website, theo đúng thứ tự ưu tiên trong đặc tả gốc:

1. Làm cho đối tác và giới học thuật tin rằng đây là một viện nghiên cứu thật.
2. Đưa Tập san ra công chúng để **đọc và trích dẫn được** (Google Scholar).
3. Thu thông tin người quan tâm qua hai form.

Thứ tự này quyết định khi phải đánh đổi. Ví dụ trang một bài Tập san quan trọng
hơn hiệu ứng động ở trang chủ.

Website **chỉ tiếng Việt**. Tiếng Trung (`zh`) đã khai báo trong CMS nhưng đang tắt;
mọi chữ cố định phải nằm trong `src/i18n/vi.json`, không viết thẳng trong component,
để sau này bật locale thứ hai không phải sửa lại từng chỗ.

---

## 2. Trạng thái hiện tại

### Đã xong và đã qua rà soát (8/22 task, 239 test tự động đang xanh)

| Phần | Nội dung |
|---|---|
| Hạ tầng | Next.js 15 App Router + TypeScript + pnpm; Payload CMS 3 nhúng cùng codebase; PostgreSQL 16 |
| Bảo mật admin | Đường dẫn admin đọc từ biến môi trường `PAYLOAD_ADMIN_ROUTE`; `/admin` trần trả 404; khóa tài khoản sau 5 lần sai, 10 phút |
| Phân quyền | Hai vai trò: biên tập viên (chỉ nội dung) và quản trị viên (đổi được cấu hình). Access control viết ở từng collection |
| Nội dung | 11 collection + 2 global, nhãn tiếng Việt, bật bản nháp/phiên bản, SEO từng bản ghi |
| Media | Tự đổi WebP, 7 cỡ ảnh, bắt buộc `alt`, kiểm chiều rộng tối thiểu theo loại ảnh |
| Hệ thiết kế | Token màu/chữ/khoảng cách/breakpoint khai báo song song ở TS và CSS, có test chống trôi hai chiều |
| Đường dẫn | `src/lib/routes.ts` — nguồn duy nhất của mọi đường dẫn công khai |
| Làm mới cache | Hook `revalidateFor` tự làm mới đúng trang khi biên tập viên lưu |

### Chưa có — phần việc bàn giao

- Khung trang: header, footer, breadcrumb, ảnh bìa trang, liên kết bỏ qua menu.
- Thành phần dùng chung: ba loại thẻ, nút, bộ lọc, phân trang, bộ bảo vệ section rỗng.
- Bộ dựng khối nội dung cho trang tĩnh (6 loại khối).
- Trang chủ và bảy trang con, cùng các trang hệ thống.
- Hai form (đăng ký nhận tin, liên hệ) — phần giao diện; chống gửi tự động dùng
  Cloudflare Turnstile.
- Tìm kiếm toàn trang (đã có kế hoạch dùng `tsvector` + `unaccent` của Postgres
  để tìm không dấu).
- `src/components/layout/` hiện **chưa tồn tại**. Có một ít việc dở dang chưa
  commit ở `src/lib/nav.ts`, `src/lib/breadcrumb.ts`, `src/i18n/vi.json`,
  `tests/unit/breadcrumb.test.ts`, `tests/e2e/layout.spec.ts` và font Roboto trong
  `public/fonts/` — dùng được hoặc bỏ, tùy người tiếp nhận.

---

## 3. Hệ thiết kế — số liệu bắt buộc

Khai báo một lần dưới dạng biến CSS, **không viết thẳng mã màu rải rác**.
Token đã có ở `src/lib/design/tokens.ts` và `src/styles/tokens.css`; hai nửa này
có test so khớp hai chiều, nên sửa một bên phải sửa bên kia.

### Màu — 11 biến

Lấy trực tiếp từ bacnhabook.vn và file logo.

| Biến | Mã | Dùng cho |
|---|---|---|
| `--vbn-primary` | `#135DA3` | Nút chính, tiêu đề mục, đường kẻ nhấn |
| `--vbn-primary-dark` | `#0F467A` | Footer, nền banner, trạng thái di chuột qua |
| `--vbn-navy` | `#284080` | Đầu dải chuyển màu, cặp với `#0868B0` như trong logo |
| `--vbn-blue-light` | `#0868B0` | Cuối dải chuyển màu |
| `--vbn-link` | `#1E73BE` | Chữ có liên kết trong bài |
| `--vbn-accent` | `#A51F24` | Nhãn nổi bật, nút viền. **Không dùng cho mảng lớn** |
| `--vbn-bg` | `#FFFFFF` | Nền chính |
| `--vbn-bg-alt` | `#F1F1F1` | Nền section xen kẽ |
| `--vbn-text` | `#0A0A0A` | Chữ |
| `--vbn-text-muted` | `#5A5A5A` | Ngày tháng, chú thích |
| `--vbn-border` | `#E0E0E0` | Đường kẻ, viền thẻ |

Màu cam `#FB631A` của trang bán sách **không dùng ở đây**.

> **Ràng buộc đã khóa, không được phá.** `--vbn-link` (`#1E73BE`) trên
> `--vbn-bg-alt` (`#F1F1F1`) đo được ≈4.37:1, **thấp hơn ngưỡng 4.5:1 mà chính
> đặc tả đặt ra**. Mười một mã màu là màu của Viện: **không ai được đổi một mã màu
> để test tương phản xanh.** Cách xử lý đã chốt: link trên nền phụ dùng
> `--vbn-primary` (≈5.96:1). Có test ghim điều này. Nếu gặp cặp màu khác cũng
> không đạt, ghi lại thành *giới hạn cách dùng* theo đúng cách trên, đừng sửa màu.

Chữ trên nền màu chính phải là **màu trắng** (vì `#135DA3` trên trắng đạt chuẩn,
nên chiều ngược lại phải là trắng).

### Chữ

Roboto cho toàn bộ phần chữ, giống bacnhabook.vn. **Tự đặt font trên máy chủ,
không gọi từ Google Fonts** — để trang tải nhanh và không gửi dữ liệu người xem ra
ngoài. Preload đúng **một** file woff2 subset tiếng Việt.

| Vai trò | Máy tính | Điện thoại | Độ đậm |
|---|---|---|---|
| Tiêu đề banner | 48px | 30px | 700 |
| Tiêu đề trang | 36px | 26px | 700 |
| Tiêu đề mục | 28px | 22px | 600 |
| Tiêu đề thẻ | 18px | 17px | 600 |
| Chữ thường | 17px | 16px | 400 |
| Chú thích, ngày | 14px | 14px | 400 |

Dòng cách **1.6** cho chữ thường, **1.25** cho tiêu đề.
Một dòng trong bài viết rộng tối đa **720px** để dễ đọc.

> **Việc cần làm ngay:** token hiện dùng thang 6 bậc với `clamp()`. Phải đối chiếu
> với bảng trên và báo lại nếu lệch. **Đừng âm thầm chọn một bên** — token là mã đã
> qua rà soát và có test chống trôi đứng sau.

### Lưới và khoảng cách

- Khung nội dung rộng tối đa **1200px**; lề hai bên **24px** máy tính, **16px** điện thoại.
- Lưới **12 cột**, khoảng hở **24px**.
- Khoảng cách theo bội số của **8**. Giữa hai section: **80px** máy tính, **48px** điện thoại.
- Điểm ngắt: **1200, 992, 768, 480**. (Lưu ý `lg` = 1200, không phải 1024 như mặc định Tailwind.)
- Brief yêu cầu nhiều khoảng trắng, nên khoảng cách giữa các section rộng hơn mức
  thông thường và **mỗi section chỉ làm một việc**.

Bảng màu mặc định của Tailwind đã bị **xóa có chủ ý**, nên `bg-white` và
`text-black` không tồn tại. Dùng utility màu của dự án.

### Thành phần dùng chung — mô tả từ đặc tả

| Thành phần | Yêu cầu |
|---|---|
| **Header** | Cố định khi cuộn, nền trắng, đổ bóng nhẹ khi đã cuộn. Logo cao 48px. Mục đang xem gạch chân màu chính. Bảy mục ở giữa, biểu tượng tìm kiếm bên phải |
| **Footer** | Nền `#0F467A`, chữ trắng. Bốn cột: logo kèm tagline, liên kết nhanh, liên hệ, mạng xã hội. Dòng bản quyền ở dưới cùng |
| **Ảnh bìa trang** | Cao **280px** máy tính, **180px** điện thoại. Tên trang đặt giữa, phủ một lớp tối để chữ luôn đọc được |
| **Breadcrumb** | Ngay dưới ảnh bìa, chữ 14px, có structured data. Mọi trang **trừ trang chủ** |
| **Thẻ tin** | Ảnh tỷ lệ 16:9, tiêu đề tối đa hai dòng, ngày, trích ba dòng. Viền 1px, bán kính 8px, nâng nhẹ khi di chuột qua |
| **Thẻ người** | Ảnh chân dung vuông, học hàm và tên, chức vụ, đơn vị. **Cả thẻ là một liên kết** |
| **Thẻ ấn phẩm** | Ảnh bìa tỷ lệ 3:4, tên, năm, nhãn loại |
| **Nút** | Ba kiểu: nền đặc màu chính, viền, và chữ kèm mũi tên. Cao **44px** để dễ bấm trên điện thoại |
| **Bộ lọc** | Hàng nút tròn trên máy tính, danh sách xổ trên điện thoại. **Lựa chọn ghi vào đường dẫn để chia sẻ được** |
| **Phân trang** | **12 mục một trang**, có số trang. **Không dùng cuộn vô tận** |
| **Form** | Nhãn nằm trên ô nhập, báo lỗi ngay dưới ô, có ô đồng ý xử lý dữ liệu, có bảo vệ chống gửi tự động |
| **Trạng thái trống** | Khi một mục chưa có nội dung thì **ẩn hẳn section đó**, không hiện khung rỗng |

---

## 4. Bảng đường dẫn

Mọi đường dẫn đã có hằng số trong `src/lib/routes.ts`.
**Không gõ lại chuỗi đường dẫn ở bất cứ đâu** — import từ module đó. Chính việc hai
người cùng tự gõ một chuỗi đã để lọt một đợt đường dẫn sai, nơi hook làm mới một địa
chỉ không tồn tại trong khi trang thật vẫn trả bản cũ.

| Trang | Đường dẫn |
|---|---|
| Trang chủ | `/` |
| Giới thiệu | `/gioi-thieu` |
| Tầm nhìn, sứ mệnh, giá trị cốt lõi | `/gioi-thieu/tam-nhin-su-menh` |
| Lịch sử hình thành | `/gioi-thieu/lich-su` |
| Cơ cấu và Hội đồng khoa học | `/gioi-thieu/hoi-dong-khoa-hoc` |
| Trang một thành viên | `/gioi-thieu/hoi-dong-khoa-hoc/<slug>` |
| Đối tác | `/gioi-thieu/doi-tac` |
| Thành tựu | `/thanh-tuu` |
| Một thành tựu | `/thanh-tuu/<slug>` |
| Ấn phẩm | `/an-pham` |
| Tập san, danh sách số | `/an-pham/tap-san` |
| Một số Tập san | `/an-pham/tap-san/<slug-so>` |
| **Một bài trong Tập san** | `/an-pham/tap-san/<slug-so>/<slug-bai>` |
| Sách, kỷ yếu, báo cáo | `/an-pham/sach-ky-yeu` |
| Gửi bài cho Tập san | `/an-pham/gui-bai` |
| Sản phẩm | `/san-pham` |
| Tin tức & Sự kiện | `/tin-tuc` |
| Một chuyên mục tin | `/tin-tuc/<chuyên mục>` |
| Một bài tin | `/tin-tuc/<slug>` |
| Thư viện | `/thu-vien` |
| Một album | `/thu-vien/<slug>` |
| Liên hệ | `/lien-he` |
| Câu hỏi thường gặp | `/lien-he/cau-hoi-thuong-gap` |
| Tìm kiếm | `/tim-kiem` |
| Chính sách bảo vệ dữ liệu cá nhân | `/chinh-sach-du-lieu` |
| Trang cảm ơn | `/cam-on` |

Lưu ý URL **một bài Tập san nằm lồng dưới slug của số**, không phải một nhánh riêng.
Đổi slug một số là đổi URL của mọi bài dưới nó, nên slug bị khóa sau lần công bố đầu.

### Quy tắc điều hướng

- Header cố định khi cuộn: logo bên trái, **7 mục** ở giữa, biểu tượng tìm kiếm bên phải.
- Ba mục có menu xổ xuống: **Giới thiệu, Ấn phẩm, Tin tức**.
- Mọi trang trừ trang chủ đều có breadcrumb ngay dưới ảnh bìa.
- Trên điện thoại, 7 mục thu vào menu ba gạch; **mục con mở bằng cách bấm, không phải di chuột qua**.
- **Không xóa đường dẫn nào sau khi đã công bố.** Nếu đổi thì chuyển hướng 301 sang đường dẫn mới.

Bảy mục menu, đúng thứ tự: **Giới thiệu, Thành tựu, Ấn phẩm, Sản phẩm,
Tin tức & Sự kiện, Thư viện, Liên hệ.**

Mục con:
- Giới thiệu → `/gioi-thieu/tam-nhin-su-menh`, `/gioi-thieu/lich-su`, `/gioi-thieu/hoi-dong-khoa-hoc`, `/gioi-thieu/doi-tac`
- Ấn phẩm → `/an-pham/tap-san`, `/an-pham/sach-ky-yeu`, `/an-pham/gui-bai`
- Tin tức & Sự kiện → ba chuyên mục (`tin-tuc-chung`, `su-kien-vbn`, `cong-dong-hoc-thuat`)

> **Đã phán:** mục menu **Sản phẩm là liên kết nội bộ thường** tới `/san-pham`.
> Câu đặc tả "dẫn ra web riêng của từng thương hiệu TMEDU, mở ở tab mới và có dấu
> hiệu là liên kết ngoài" nói về **các thẻ thương hiệu trên trang đó**, không nói về
> mục menu — một mục menu không thể trỏ tới nhiều website cùng lúc.

---

## 5. Trang chủ — mười section

Mười section, từ trên xuống. **Nền trắng và `#F1F1F1` xen kẽ nhau.**
Cấu hình nằm ở global `home`; mỗi section là một nhóm field có `enabled`, `heading`,
`intro`, `ctaLabel` (trừ hai trường hợp nêu dưới).

| # | Khóa trong CMS | Section | Nội dung | Nguồn dữ liệu | Điều hướng |
|---|---|---|---|---|---|
| 1 | `banner` | Banner | Một ảnh tĩnh theo key visual. Tên Viện, slogan, một câu định vị, hai nút | Nhập cố định | Nút chính cuộn xuống section 2, nút phụ cuộn xuống form |
| 2 | `about` | Về Viện Bác Nhã | Một đoạn giới thiệu, ba giá trị cốt lõi dạng thẻ có biểu tượng | Nhập cố định | Nút "Tìm hiểu thêm" sang `/gioi-thieu` |
| 3 | `activities` | Lĩnh vực hoạt động | Sáu lĩnh vực, lưới 3 cột có đánh số | Nhập cố định | **Không** |
| 4 | `achievements` | Thành tựu nổi bật | Bốn thành tựu mới nhất: mốc thời gian, tên, một dòng mô tả, ảnh | CMS, tự động | Thẻ sang trang thành tựu, nút sang `/thanh-tuu` |
| 5 | `products` | Sản phẩm học thuật | Ba thẻ: Đào tạo, Xuất bản, Hợp tác giáo dục, mỗi thẻ có tiêu đề và hai dòng | CMS | **Cả thẻ** sang `/san-pham` |
| 6 | `publications` | Ấn phẩm mới | Bốn ấn phẩm mới nhất: ảnh bìa, tên, năm | CMS | Nút sang `/an-pham` |
| 7 | `news` | Tin tức | Một bài nổi bật ảnh lớn bên trái, ba bài gần nhất dạng danh sách bên phải | CMS | Nút sang `/tin-tuc` |
| 8 | `partners` | Kết nối chuyên môn | Một câu dẫn, lưới logo đối tác xám, hiện màu khi di chuột qua | CMS | Nút sang `/gioi-thieu/doi-tac` |
| 9 | `gallery` | Thư viện | Dải ảnh ngang kéo được bằng tay, sáu ảnh gần nhất | CMS | Nút sang `/thu-vien` |
| 10 | `newsletter` | Đăng ký nhận bản tin | Nền màu chính. Form một hàng: họ tên, email, đơn vị công tác, ô đồng ý, nút gửi | Ghi vào CSDL và gửi email báo | Hiện lời cảm ơn ngay tại chỗ |

Hai ngoại lệ: `activities` và `products` **không có** `ctaLabel`, vì section 3
không có điều hướng và section 5 lấy cả thẻ làm liên kết.
Chỉ `news` có ô chọn bài nổi bật (`featuredPost`, giới hạn bài đã công bố);
các section CMS khác lấy tự động "mới nhất".

### Ba quy tắc cứng của trang chủ

1. **Section nào chưa có dữ liệu thì ẩn hẳn**, không hiện khung rỗng hay ảnh giả.
2. **Không đặt số liệu thành tựu (50+, 1000+...) lên trang chủ cho tới khi có nguồn.**
   Và **không đưa lời chứng thực học viên vào** — bốn lời trong file Sitemap là chữ
   tạm, có tên công ty không tồn tại. Không được dựng section cho chúng, kể cả dưới
   dạng dữ liệu mẫu.
3. **Toàn bộ trang chủ chỉ có một ảnh tải ngay là ảnh banner**, các ảnh còn lại tải trễ.
   **Không dùng slider tự chạy ở banner.**

---

## 6. Bảy trang con

Mọi trang đều có ảnh bìa mang tên trang, breadcrumb, và thẻ SEO riêng.

### 6.1 Giới thiệu

`/gioi-thieu` là **một trang đầy đủ, không phải trang điều hướng**: thư ngỏ của
Viện trưởng kèm ảnh và chữ ký, tổng quan về Viện, rồi bốn khối dẫn sang bốn trang con.

| Trang con | Nội dung |
|---|---|
| Tầm nhìn, sứ mệnh | Tầm nhìn, sứ mệnh, bốn định hướng, ba giá trị cốt lõi kèm đoạn diễn giải đã có trong file Sitemap |
| Lịch sử hình thành | Dòng thời gian dọc từ 2012 đến nay, mỗi mốc có năm, một câu, ảnh nếu có. Mốc thành lập nêu rõ số quyết định |
| Cơ cấu và Hội đồng khoa học | **Sơ đồ tổ chức dựng bằng HTML** (không dùng ảnh chụp, để đọc được trên điện thoại), rồi lưới thẻ từng thành viên. Bấm vào thẻ ra trang riêng |
| Trang một thành viên | Ảnh, học hàm và tên, chức vụ trong Hội đồng, đơn vị công tác, tiểu sử, danh sách công trình, **các bài của họ trong Tập san** |
| Đối tác | Lưới logo chia hai nhóm: trường đại học, và cộng đồng chuyên môn. Cuối trang có đoạn "Cơ hội hợp tác" và nút sang Liên hệ |

### 6.2 Thành tựu

Danh sách dạng **lưới ba cột**, lọc theo năm và theo loại (công trình nghiên cứu,
hội thảo do Viện tổ chức, dự án, giải thưởng). Mỗi thẻ có mốc thời gian, tên,
một dòng mô tả, ảnh. Bấm vào ra trang chi tiết gồm bài viết, bộ ảnh, tài liệu tải
về nếu có, và các thành tựu liên quan.

### 6.3 Ấn phẩm — phần quan trọng nhất

Đặc tả ghi rõ đây là chỗ Brief "chưa nghĩ ra cách điều hướng". Cách làm đã chốt,
chia ba tầng:

1. `/an-pham/tap-san` hiện **số mới nhất ở trên cùng** (ảnh bìa lớn, lời giới thiệu,
   ba con số nổi bật, nút đọc và nút tải), bên dưới là lưới các số cũ lọc theo năm.
2. Trang một số, ví dụ `/an-pham/tap-san/so-1-2024`: ảnh bìa, lời giới thiệu của
   Hội đồng, **mục lục tất cả bài kèm tác giả và số trang**, nút tải toàn số.
3. Trang một bài: tên bài, tác giả và đơn vị, tóm tắt, từ khóa, số trang, nút tải
   PDF, **cách trích dẫn sẵn để sao chép**, và các bài cùng số.

> **Tầng thứ ba là phần quan trọng nhất của cả website.** Có trang riêng cho từng
> bài thì Google Scholar mới ghi nhận được, và người khác mới trích dẫn được bằng
> một đường dẫn cố định. Trang này phải có đủ thẻ `citation_*` (xem mục 8).

Bản đầu **không công bố toàn văn**: chỉ tóm tắt cộng PDF tải về. Ô `fullText` có
trong CSDL nhưng ẩn khỏi form nhập và để trống. `pdf` **không bắt buộc**, vì bản
quyền có thể không cho công khai từng bài — giao diện phải xử lý trường hợp không
có PDF.

Hai trang còn lại: `/an-pham/sach-ky-yeu` là lưới ảnh bìa lọc theo loại và năm;
`/an-pham/gui-bai` là trang thể lệ, chính sách xuất bản, mẫu trình bày tải về,
và địa chỉ email nhận bài.

### 6.4 Sản phẩm

**Một trang duy nhất**, chia ba nhóm: **Đào tạo, Xuất bản, Hợp tác giáo dục**.
Mỗi nhóm là một hàng thẻ; mỗi thẻ có logo thương hiệu, tên, hai dòng mô tả, nút sang
web riêng của thương hiệu đó — **mở tab mới, có dấu hiệu là liên kết ngoài**.
Đầu trang nói rõ vai trò của Viện trong hệ sinh thái TMEDU là nghiên cứu và giám sát
chuyên môn.

### 6.5 Tin tức và Sự kiện

Ba chuyên mục dạng tab: Tin tức chung, Sự kiện VBN, Cộng đồng học thuật.
Bài nổi bật ở trên cùng, bên dưới là **lưới ba cột, phân trang 12 bài**.
Cần có ô tìm trong tin.

Trang một bài: tiêu đề, ngày đăng, chuyên mục, ảnh đại diện, nội dung, nút chia sẻ,
**ba bài liên quan**. Tin sự kiện có thêm khối thời gian và địa điểm ở đầu bài.
Cuối trang danh sách có lời mời đăng ký nhận bản tin.

### 6.6 Thư viện

Lưới album, lọc theo năm và loại. Mỗi album có ảnh bìa, tên sự kiện, ngày, **số ảnh**.
Bấm vào mở trang album với lưới ảnh; bấm tiếp mở ảnh lớn có **phím mũi tên** và
**đóng bằng phím Esc**. Video nhúng từ YouTube, **chỉ tải khi người xem bấm**.

### 6.7 Liên hệ

Hai cột: bên trái là địa chỉ, email, điện thoại, giờ làm việc, mạng xã hội; bên phải
là form gồm họ tên, email, điện thoại, chủ đề, nội dung, ô đồng ý. Bản đồ Google nhúng
bên dưới, **chỉ tải khi người xem bấm**.

Trang Câu hỏi thường gặp **chỉ làm khi Viện có câu hỏi thật**; nếu chưa có thì không
đưa vào menu.

### 6.8 Trang hệ thống

- **Tìm kiếm toàn trang** có lọc theo loại nội dung.
- **Trang 404** có ô tìm và liên kết về các mục chính.
- **Trang cảm ơn** sau khi gửi form.
- **Trang chính sách bảo vệ dữ liệu cá nhân** — bắt buộc, vì website có thu email.

---

## 7. Hợp đồng dữ liệu

Payload chạy cùng codebase, nên trang server-side đọc dữ liệu qua Local API
(`payload.find`, `payload.findGlobal`) — nhanh hơn gọi HTTP vào chính mình.
REST và GraphQL cũng có nếu cần cho phần client.

### Quy tắc quan trọng nhất của toàn bộ phần front-end

```ts
// ĐÚNG — bắt buộc trên mọi trang công khai
await payload.find({ collection: 'journal-articles', overrideAccess: false })
```

**Mọi lần đọc dữ liệu cho trang công khai phải truyền `overrideAccess: false`.**
Mặc định của Local API là `true`, tức **bỏ qua toàn bộ phân quyền**. Hậu quả cụ thể
đã được kiểm chứng bằng test: trang một thành viên đọc danh sách bài Tập san của họ
qua quan hệ `joins`, và `sanitizeJoinQuery` của Payload **chỉ** hỏi phân quyền của
collection được join khi `overrideAccess === false`. Thiếu nó thì trang thành viên
sẽ bày **tên bài và tóm tắt của những bài chưa công bố** — tức làm lộ bài đang bình
duyệt. Có test ghim cả ba nửa: khách thấy rỗng, biên tập viên thấy bản nháp, và
đường đọc mặc định thấy bản nháp (ghim có chủ ý để tài liệu hóa cái bẫy).

Không thêm `where: { _status: 'published' }` vào join để chữa — làm vậy thì biên
tập viên cũng không xem được bản nháp, mà họ có quyền xem.

### Mười một collection và field của chúng

Mọi collection đều bật bản nháp/phiên bản; công chúng chỉ đọc được bản đã công bố.
Trường nào người đọc thấy thì đã `localized: true`.

| Collection | Field |
|---|---|
| `posts` | `title`, `slug`, `category` (`tin-tuc-chung`/`su-kien-vbn`/`cong-dong-hoc-thuat`), `eventStart`, `eventLocation` (chỉ hiện với chuyên mục sự kiện), `publishedAt`, `featured`, `excerpt`, `featuredImage`, `content` (richText), `seo` |
| `achievements` | `title`, `slug`, `type` (4 loại), `achievedAt`, `excerpt`, `featuredImage`, `content`, `images[]`, `videoUrl`, `seo` |
| `albums` | `title`, `slug`, `eventDate`, `description`, `coverImage`, `images[]` (`image`, `caption`), `videoUrl`, `related` (quan hệ đa hình tới `posts` hoặc `achievements`), `seo` |
| `journal-issues` | `number`, `year`, `slug`, `coverImage`, `introduction`, `issn`, `pdf`, `highlights[]` (`value`, `label` — **ba con số nổi bật**), `seo` |
| `journal-articles` | `issue` (bắt buộc), `title`, `slug`, `authors[]` (`displayName` bắt buộc, `affiliation`, `member`), `abstract` (bắt buộc), `keywords[]`, `pageStart`, `pageEnd`, `pdf` (không bắt buộc), `fullText` (ẩn, để trống), `seo` |
| `publications` | `type` (sách/kỷ yếu/báo cáo), `title`, `slug`, `year`, `coverImage`, `description`, `previewFile`, `purchaseUrl`, `seo` |
| `members` | `title` (học hàm và tên), `slug`, `photo`, `role`, `affiliation`, `bio`, `works[]`, `order`, `journalArticles` (**joins**, không nhập tay), `seo` |
| `partners` | `title`, `logo`, `group` (trường đại học / cộng đồng chuyên môn), `website`, `order` — **không có slug, không có trang chi tiết** |
| `products` | `group` (`dao-tao`/`xuat-ban`/`hop-tac-giao-duc`), `title`, `logo`, `description`, `website` (bắt buộc) — **không có slug** |
| `pages` | `title`, `slug`, `coverImage`, `content` (6 loại khối), `seo` |
| `media` | `alt` (bắt buộc), `kind` (`featured` 16:9 ≥1200px / `portrait` vuông ≥600px / `cover` 3:4) + 7 cỡ tự sinh, WebP |
| `documents` | Upload **chỉ PDF**, cho PDF toàn số, PDF bài, file xem trước ấn phẩm |

Nhóm field dùng chung: `slug` (+ `slugLocked` ẩn), `seo` (`metaTitle`, `metaDescription`,
`ogImage` — đều localized), `images[]`, `videoUrl`.

**Sáu loại khối** cho `pages`: `paragraph`, `image`, `list`, `table`, `quote`, `buttons`.
Không có khối thứ bảy; khối lạ bị CSDL từ chối.

### Hai global

- `home` — mười nhóm section ở mục 5, cộng `seo`.
- `site-settings` — `tagline`, `address`, `email`, `phone`, `openingHours`,
  `socialLinks[]` (`platform`, `url`), `copyright`, `logo`.
  Footer và trang Liên hệ đọc từ đây.

### SEO lúc xuất, không lúc lưu

`resolveSeo(doc)` ở `src/lib/seo-defaults.ts` tính tiêu đề và mô tả **lúc render**,
lấy từ `seo.metaTitle` / `seo.metaDescription` nếu biên tập viên đã nhập, nếu không
thì cắt từ `title` (70 ký tự) và `excerpt` (160 ký tự). **Không ghi giá trị tính được
trở lại CSDL** — một `metaTitle` đã lưu sẽ hỏng khi tiêu đề đổi, và che mất việc biên
tập viên thực sự nhập ô nào.

### Làm mới cache

Hook `revalidateFor` tự gọi `revalidatePath` cho đúng trang khi biên tập viên lưu
bản đã công bố, kể cả trang cũ khi đổi chuyên mục hay đổi tác giả. Năm collection nuôi
trang chủ cũng làm mới `/`. Front-end không phải làm gì, chỉ cần **không gõ lại chuỗi
đường dẫn** để hai bên không trôi khỏi nhau.

---

## 8. SEO và dữ liệu có cấu trúc

- Mỗi trang có thẻ tiêu đề và mô tả riêng, **chỉ một thẻ H1**, đường dẫn không dấu.
- Đánh dấu dữ liệu có cấu trúc theo schema.org:
  - `Organization` cho toàn trang
  - `Person` cho thành viên Hội đồng
  - `Article` cho tin
  - `Event` cho sự kiện
  - `ScholarlyArticle` cho bài Tập san
  - `BreadcrumbList` cho breadcrumb
- Trang một bài Tập san phải có đủ thẻ meta cho Google Scholar:
  `citation_title`, `citation_author` (một thẻ cho mỗi tác giả, **đúng thứ tự**),
  `citation_publication_date`, `citation_journal_title`, `citation_firstpage`,
  `citation_lastpage`, `citation_pdf_url`.
- Thứ tự tác giả trong mảng `authors` **là nội dung, không phải trang trí** — trên
  một bài được trích dẫn, đổi thứ tự là đổi thông tin. Có test ghim thứ tự với bài
  bảy tác giả.
- Cần `sitemap.xml`, `robots.txt`, canonical, Open Graph.

---

## 9. Tiếp cận và hiệu năng — bắt buộc

### Tiếp cận

- **Thiết kế bắt đầu từ màn hình 360px** rồi mở rộng lên.
- **Mọi thứ dựa vào di chuột qua đều phải có cách bấm tương đương** (đặc tả nêu
  thẳng popup Hội đồng trong Brief là ví dụ).
- **Vùng bấm tối thiểu 44×44px.** Kiểm tra bằng cách **liệt kê** mọi vùng bấm trong
  header và footer, không kiểm mẫu vài cái.
- Độ tương phản chữ nền **từ 4.5:1**.
- **Duyệt được bằng bàn phím, có viền khi được chọn, có liên kết bỏ qua menu.**
- Album: phím mũi tên để chuyển ảnh, Esc để đóng.

### Hiệu năng — đo trên điện thoại tại Việt Nam, mạng 4G

| Chỉ số | Mục tiêu |
|---|---|
| Trang chủ hiện nội dung chính | dưới **2,5 giây** |
| Phản hồi khi bấm | dưới **200 mili giây** |
| Bố cục không nhảy khi tải (CLS) | dưới **0,1** |
| Dung lượng trang chủ | dưới **1,5 MB** |

Cách đạt: ảnh WebP nhiều cỡ (đã có), ảnh ngoài màn hình tải trễ, font tự đặt trên
máy chủ, **bản đồ và video chỉ tải khi bấm**, bộ nhớ đệm trang, kèm CDN nếu có khách
nước ngoài. **Không dùng slider tự chạy ở banner.**

Dự án đã cấu hình Lighthouse CI; ngưỡng trên là ngưỡng phải qua.

---

## 10. Ràng buộc không được vi phạm

Đây là những điều đặc tả nêu thẳng, không phải sở thích:

1. **Không gọi Google Fonts, Google Analytics hay reCAPTCHA.** Dữ liệu người xem
   không được gửi sang bên thứ ba. Roboto tự đặt trên máy chủ; thống kê dùng Umami
   tự host; chống gửi tự động dùng Cloudflare Turnstile.
2. **Không thống kê không nguồn** (50+, 1000+) và **không lời chứng thực của công ty
   không tồn tại**, kể cả trong dữ liệu mẫu hay test.
3. **Không đổi một mã màu nào** để test tương phản xanh. Ghi lại thành giới hạn cách
   dùng (xem mục 3).
4. **Không gõ lại chuỗi đường dẫn** ngoài `src/lib/routes.ts`.
5. **Không xóa đường dẫn đã công bố**; đổi thì chuyển hướng 301.
6. **Không để khóa, mật khẩu hay chuỗi kết nối trong mã nguồn** — tất cả đọc từ biến
   môi trường. Repo chỉ có `.env.example`.
7. **Không đổi tên thư mục `src/app/(payload)/admin`** — đường dẫn admin thật là một
   giá trị bí mật đọc từ biến môi trường và không được commit thành tên thư mục.
8. Mọi chữ hiển thị **bằng tiếng Việt, đúng tên đặc tả dùng**. Nhân sự văn phòng nhập
   nội dung theo tờ đặc tả; một nhãn không khớp là một ô họ không tìm thấy.
9. Chữ cố định nằm trong `src/i18n/vi.json`, không viết thẳng trong component.
10. Dữ liệu người đăng ký và liên hệ **chỉ xem được trong CMS**, không có trang công khai.
    Có đường hủy đăng ký hoạt động được; chữ đồng ý theo Nghị định 13/2023.

### Quy ước mã nguồn

Tên tệp tiếng Anh chữ thường nối gạch ngang. Không để lại mã bị chú thích.
Ghi chú commit tiếng Việt, mỗi commit một việc trọn vẹn. TDD: viết test trước,
xem nó đổ **vì đúng lý do mình chờ**, rồi mới cài đặt.

---

## 11. Việc còn mở — cần người làm front-end quyết

Bốn việc đã biết là còn mở, có chủ ý, vì chúng thuộc phần routing mà front-end sở hữu:

1. **`/tin-tuc/<chuyên mục>` và `/tin-tuc/<slug>` nằm cùng một mức.** Một bài có slug
   trùng mã chuyên mục (ví dụ slug `su-kien-vbn`) sẽ che trang danh sách chuyên mục.
   Hiện **chưa có gì chặn**. Hai người thực hiện độc lập đã cùng chỉ ra, nên đây là
   việc phải làm, không phải việc nên xem xét. Cách rẻ nhất: chặn ba mã chuyên mục làm
   slug ngay trong định nghĩa `posts`, kèm thông báo tiếng Việt nói rõ vì sao.
2. **Trang tĩnh (`pages`) chưa có đường dẫn lồng.** Năm trang tĩnh trong bảng đường dẫn
   nằm ở các nhánh khác nhau (`/gioi-thieu/lich-su`, `/an-pham/gui-bai`,
   `/lien-he/cau-hoi-thuong-gap`, `/chinh-sach-du-lieu`...), nên một `slug` trần không
   đủ. Phải chọn giữa **một ô `path` đầy đủ** hay **một quan hệ cha**. Vì chưa chọn,
   `pages` hiện **không có hook làm mới cache** — cố tình để trống, vì làm mới sai đường
   dẫn tệ hơn không làm mới.
3. **`publications` có `slug` nhưng bảng đường dẫn không cho nó trang chi tiết.** Giữ
   slug là quyết định có chủ ý: nếu lưới thẻ ở `/an-pham/sach-ky-yeu` không chứa nổi
   mô tả + file xem trước + nơi mua thì cần trang chi tiết, và gắn slug về sau tốn
   migration trên dữ liệu đã nhập. Người làm front-end quyết trang đó có tồn tại hay không.
4. **`/api/documents` hiện liệt kê được toàn bộ PDF** (`read: () => true`), nên PDF của
   số Tập san chưa công bố tải về được trước khi số ra. Siết lại thì trang công khai
   không phục vụ được PDF đã công bố. Câu trả lời đúng phụ thuộc việc Caddy có phục vụ
   thẳng thư mục `documents/` hay không — thuộc phần triển khai, nhưng front-end cần biết.

Ngoài ra, hai điểm nhỏ cần biết khi dựng trang:

- **`publishedAt` có thể `null`** với các bản ghi được công bố trước khi ô này tự điền.
  Trang danh sách tin **không được giả định non-null** làm khóa sắp xếp.
- **Chưa có hook `afterDelete` ở bất kỳ collection nào**, nên xóa một bản ghi đã công bố
  để trang của nó và mọi danh sách trỏ tới nó giữ cache cũ. Quy trình đúng của biên tập
  viên là **rút công bố** chứ không xóa, và rút công bố thì đã làm mới đúng.

---

## 12. Môi trường và cách chạy

```powershell
pnpm install
```

```powershell
pnpm dev
```

Cần một file `.env` dựa trên `.env.example`, trong đó có:

- `DATABASE_URI` — PostgreSQL 16
- `DATABASE_URI_TEST` — CSDL **riêng** cho test; tên phải kết thúc `_test`, phải khác
  `DATABASE_URI`, và host phải đúng là `localhost` hoặc `127.0.0.1`. Bộ test chạy
  `DROP DATABASE`, nên ba lớp kiểm này là cố ý.
- `PAYLOAD_SECRET`
- `PAYLOAD_ADMIN_ROUTE` — đường dẫn admin bí mật; **không có giá trị mặc định**, thiếu
  là app không chạy (có chủ ý, để biến này không bao giờ thành tùy chọn).

Chạy test:

```powershell
pnpm exec vitest run
```

```powershell
pnpm exec playwright test
```

Playwright cấu hình 5 project: chromium, firefox, webkit, iPhone 14, Pixel 7.
Hai project điện thoại là cách chứng minh ngưỡng 360px và vùng bấm 44×44px.

> **Lưu ý về máy đang dùng:** Firefox **không khởi chạy được** trên máy phát triển
> hiện tại (`spawn UNKNOWN`; bản thân `firefox.exe` báo lỗi cấu hình side-by-side).
> Đó là lỗi môi trường: mỗi lần chạy sẽ có đúng **2 lỗi firefox không phải lỗi của mã**.
> Bỏ qua đúng hai lỗi đó và không bỏ qua gì khác.

Sinh lại import map của admin sau khi thêm component admin:

```powershell
$env:PAYLOAD_CONFIG_PATH="src/payload.config.ts"; pnpm exec payload generate:importmap
```

---

## 13. Bàn giao mong đợi

| # | Hạng mục | Định nghĩa hoàn thành |
|---|---|---|
| 1 | Khung trang | Header (cố định, dropdown, hamburger bấm được bằng bàn phím), footer bốn cột từ `site-settings`, breadcrumb có structured data, ảnh bìa trang 280/180px, liên kết bỏ qua menu hoạt động |
| 2 | Thành phần dùng chung | Ba loại thẻ, nút ba kiểu cao 44px, bộ lọc ghi vào query string, phân trang 12 mục, bộ bảo vệ section rỗng |
| 3 | Bộ dựng khối | Sáu loại khối của `pages`, từ chối khối lạ |
| 4 | Trang chủ | Mười section đúng thứ tự, nền xen kẽ, section rỗng ẩn hẳn, chỉ banner tải ngay |
| 5 | Giới thiệu | Trang chính đầy đủ + bốn trang con, sơ đồ tổ chức dựng bằng HTML, trang một thành viên có bài Tập san qua `joins` |
| 6 | Thành tựu | Lưới ba cột, lọc năm và loại, trang chi tiết |
| 7 | **Ấn phẩm** | Ba tầng Tập san; **trang một bài có đủ thẻ `citation_*` và khối "cách trích dẫn"**; sách kỷ yếu; gửi bài |
| 8 | Sản phẩm | Một trang ba nhóm, thẻ mở tab mới có dấu hiệu liên kết ngoài |
| 9 | Tin tức | Ba tab chuyên mục, phân trang 12, ô tìm, trang một bài có ba bài liên quan, khối thời gian–địa điểm cho tin sự kiện |
| 10 | Thư viện | Lưới album, trang album, xem ảnh lớn có mũi tên và Esc, video chỉ tải khi bấm |
| 11 | Liên hệ | Hai cột, form, bản đồ chỉ tải khi bấm |
| 12 | Trang hệ thống | Tìm kiếm có lọc theo loại, 404 có ô tìm, cảm ơn, chính sách dữ liệu |
| 13 | Hai form | Giao diện + Turnstile + đường hủy đăng ký |
| 14 | SEO | `generateMetadata` mọi trang, JSON-LD sáu loại schema, sitemap, robots, canonical, Open Graph |
| 15 | Kiểm thử | Unit cho logic thuần; Playwright cho khung trang, bàn phím, 360px, 44×44px; Lighthouse CI qua bốn ngưỡng ở mục 9 |
| 16 | Chuyển hướng | Mục quản lý chuyển hướng 301 trong CMS, **nhãn đúng là "Chuyển hướng"** — thông báo khóa slug trong admin đang trỏ người dùng tới đúng tên đó |

### Hai thứ nên đọc trong repo trước khi bắt đầu

- `src/lib/design/tokens.ts` và `src/styles/tokens.css` — hệ thiết kế, kèm ghi chú về
  giới hạn cách dùng của `--vbn-link`.
- `src/lib/routes.ts` — bảng đường dẫn, kèm lời giải thích vì sao nó tồn tại.

Và một thói quen đã trả giá để học được trên dự án này: **một test chỉ kiểm tên field
mà không kiểm hình dạng thì không chứng minh được gì.** Đã có lần bộ test xanh trong khi
`localized: true` bị xóa khỏi `title` — locale tiếng Trung sẽ phục vụ chữ tiếng Việt mà
không ai biết. Test field nên so cả `{type, localized, required}` và so **hai chiều**:
mọi field đặc tả có mặt, và không có field nào ngoài danh sách.
