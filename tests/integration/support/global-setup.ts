import pg from 'pg'
import { adminDatabaseUri, getTestDatabaseUri } from './env'

/** Tạo lại database kiểm thử từ đầu mỗi lần chạy; schema được Payload push khi khởi tạo. */
export default async function setup(): Promise<void> {
  const { uri, name } = adminDatabaseUri(getTestDatabaseUri())
  const client = new pg.Client({ connectionString: uri })
  await client.connect()
  try {
    await client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`)
    await client.query(`CREATE DATABASE "${name}"`)
  } finally {
    await client.end()
  }
}
