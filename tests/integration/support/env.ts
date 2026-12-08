import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export function loadProjectEnv(): void {
  const file = resolve(process.cwd(), '.env')
  if (existsSync(file)) process.loadEnvFile(file)
}

function databaseName(uri: string): string {
  return decodeURIComponent(new URL(uri).pathname.replace(/^\//, ''))
}

/**
 * Lấy URI của database kiểm thử và từ chối mọi thứ trông giống database dev.
 * Test integration xóa sạch dữ liệu giữa các ca, nên đây là chốt chặn cuối cùng.
 */
const ALLOWED_HOSTS = ['localhost', '127.0.0.1']

export function getTestDatabaseUri(): string {
  loadProjectEnv()
  const uri = process.env.DATABASE_URI_TEST
  if (!uri) throw new Error('Thiếu biến môi trường DATABASE_URI_TEST (xem .env.example)')

  const host = new URL(uri).hostname
  if (!ALLOWED_HOSTS.includes(host)) {
    throw new Error(`Từ chối chạy test trên máy "${host}": harness xóa database nên chỉ được chạy trên localhost hoặc 127.0.0.1`)
  }
  const name = databaseName(uri)
  if (!name.endsWith('_test')) {
    throw new Error(`Từ chối chạy test trên database "${name}": tên database kiểm thử phải kết thúc bằng _test`)
  }
  if (process.env.DATABASE_URI && databaseName(process.env.DATABASE_URI) === name) {
    throw new Error('DATABASE_URI_TEST trùng với database dev (DATABASE_URI)')
  }
  return uri
}

export function adminDatabaseUri(testUri: string): { uri: string; name: string } {
  const url = new URL(testUri)
  const name = databaseName(testUri)
  url.pathname = '/postgres'
  return { uri: url.toString(), name }
}
