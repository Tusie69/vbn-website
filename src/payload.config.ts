import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vi } from '@payloadcms/translations/languages/vi'
import path from 'node:path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { getAdminRoute } from './lib/admin-route'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Thiếu biến môi trường ${name}`)
  return value
}

export default buildConfig({
  admin: { user: 'users' },
  routes: { admin: getAdminRoute() },
  collections: [
    {
      slug: 'users',
      auth: true,
      labels: { singular: 'Người dùng', plural: 'Người dùng' },
      fields: [],
    },
  ],
  editor: lexicalEditor(),
  i18n: {
    supportedLanguages: { vi },
    fallbackLanguage: 'vi',
  },
  localization: {
    locales: ['vi', 'zh'],
    defaultLocale: 'vi',
  },
  secret: requireEnv('PAYLOAD_SECRET'),
  db: postgresAdapter({
    pool: { connectionString: requireEnv('DATABASE_URI') },
  }),
  sharp,
  typescript: { outputFile: path.resolve(process.cwd(), 'src/payload-types.ts') },
})
