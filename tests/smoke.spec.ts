import { expect, test } from '@playwright/test'
import { getAdminRoute } from '../src/lib/admin-route'

const adminRoute = getAdminRoute()

test('trang chủ trả về 200 và có đúng một thẻ h1', async ({ page }) => {
  const response = await page.goto('/')
  expect(response?.status()).toBe(200)
  await expect(page.locator('h1')).toHaveCount(1)
})

test('đường dẫn admin hiện form đăng nhập của Payload', async ({ page }) => {
  await page.goto(adminRoute)
  await expect(page).toHaveURL(new RegExp(`^[^?#]*${adminRoute}(/|$)`))
  await expect(page.locator('input[name="email"]')).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('input[name="password"]')).toBeVisible()
})

test('đường dẫn /admin mặc định trả về 404 khi không phải đường dẫn admin đã cấu hình', async ({
  request,
}) => {
  test.skip(adminRoute === '/admin', 'PAYLOAD_ADMIN_ROUTE đặt đúng /admin')
  expect((await request.get('/admin')).status()).toBe(404)
  expect((await request.get('/admin/login')).status()).toBe(404)
  expect((await request.get(adminRoute)).status()).toBe(200)
})
