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
| `DATABASE_URI_TEST` | Database riêng cho test integration (`vbn_test`). Bị xóa và tạo lại mỗi lần chạy; phải kết thúc bằng `_test` và khác `DATABASE_URI` |
| `PAYLOAD_SECRET` | Khóa bí mật của Payload |
| `PAYLOAD_ADMIN_ROUTE` | Đường dẫn vào trang quản trị, bắt buộc, khác `/admin`. Đọc lúc build; đổi giá trị phải build lại |
| `POSTGRES_USER`, `POSTGRES_PASSWORD` | Dùng bởi `docker/compose.dev.yml` |

## Kiểm thử

```bash
pnpm vitest run                       # test đơn vị và test integration (cần Postgres đang chạy)
pnpm vitest run --project unit        # chỉ test đơn vị, không cần Postgres
pnpm playwright test                  # test e2e trên chromium, firefox, webkit, iPhone 14, Pixel 7
```

Lần đầu cần `pnpm exec playwright install`.

## Nhãn trang quản trị còn tiếng Anh

Đã bật `i18n.supportedLanguages` với `vi`. Khi mở admin, những chỗ còn tiếng Anh (sẽ dịch ở Task 4):

- Tiêu đề nhóm trên thanh điều hướng: `Collections`
- Mô tả meta của trang: `Payload is a headless CMS and application framework built with TypeScript, Node.js, and React.`
- Tên site trong meta và hậu tố tiêu đề tab: `Payload App`, `Payload`

## Hệ thiết kế

Màu, cỡ chữ, khoảng cách, điểm ngắt và số đo bố cục khai báo một lần ở `src/lib/design/tokens.ts` và `src/styles/tokens.css`; `tests/unit/tokens.test.ts` bắt mọi chỗ hai tệp lệch nhau. Không viết mã màu trực tiếp, không dùng `#FB631A`.

- `--vbn-link` (`text-link`) chỉ dùng cho chữ liên kết trên nền `--vbn-bg`: tương phản 4.94:1. Trên `--vbn-bg-alt` nó chỉ đạt 4.37:1, thấp hơn mức 4.5:1, nên liên kết trên nền đó dùng `--vbn-primary` (`text-primary`, 5.95:1). Mã màu là của Viện, không chỉnh.
