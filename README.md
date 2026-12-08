# Viện Bác Nhã

Website của Viện Bác Nhã: trang công khai và hệ quản trị nội dung bằng tiếng Việt. Một ứng dụng Next.js 15 (App Router) nhúng Payload 3, dữ liệu trong PostgreSQL 16.

## Chạy ở máy dev

Cần Node 20.12 trở lên, pnpm và Docker.

```bash
cp .env.example .env        # rồi điền PAYLOAD_SECRET và mật khẩu Postgres
docker compose --env-file .env -f docker/compose.dev.yml up -d
pnpm install
pnpm dev
```

- Trang công khai: http://localhost:3000
- Trang quản trị: http://localhost:3000 cộng giá trị `PAYLOAD_ADMIN_ROUTE`. Lần đầu vào, Payload yêu cầu tạo người dùng đầu tiên.

## Biến môi trường

| Biến | Ý nghĩa |
| --- | --- |
| `DATABASE_URI` | Chuỗi kết nối Postgres |
| `PAYLOAD_SECRET` | Khóa bí mật của Payload |
| `PAYLOAD_ADMIN_ROUTE` | Đường dẫn vào trang quản trị, bắt buộc, khác `/admin`. Đọc lúc build; đổi giá trị phải build lại |
| `POSTGRES_USER`, `POSTGRES_PASSWORD` | Dùng bởi `docker/compose.dev.yml` |

## Kiểm thử

```bash
pnpm vitest run                       # test đơn vị
pnpm playwright test                  # test e2e trên chromium, firefox, webkit, iPhone 14, Pixel 7
```

Lần đầu cần `pnpm exec playwright install`.

## Nhãn trang quản trị còn tiếng Anh

Đã bật `i18n.supportedLanguages` với `vi`. Khi mở admin, những chỗ còn tiếng Anh (sẽ dịch ở Task 4):

- Tiêu đề nhóm trên thanh điều hướng: `Collections`
- Mô tả meta của trang: `Payload is a headless CMS and application framework built with TypeScript, Node.js, and React.`
- Tên site trong meta và hậu tố tiêu đề tab: `Payload App`, `Payload`
