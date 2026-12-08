import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vi } from '@payloadcms/translations/languages/vi'
import path from 'node:path'
import { buildConfig, type CollectionConfig, type GlobalConfig } from 'payload'
import sharp from 'sharp'
import { collections as defaultCollections, globals as defaultGlobals } from './collections'
import { adminMeta, viTranslations } from './i18n/payload-vi'
import { getAdminRoute } from './lib/admin-route'

export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Thiếu biến môi trường ${name}`)
  return value
}

type Options = {
  databaseUri: string
  collections?: CollectionConfig[]
  globals?: GlobalConfig[]
  /** Chỉ dùng cho test: ép Payload đẩy schema vào database ngay cả khi không ở chế độ dev. */
  pushSchema?: boolean
  /** Test tắt việc ghi lại payload-types.ts để collection chỉ dành cho test không lọt vào kiểu của dự án. */
  autoGenerateTypes?: boolean
}

/** Một nơi duy nhất dựng cấu hình Payload; test integration dùng cùng hàm này với database riêng. */
export function createPayloadConfig({ databaseUri, collections = defaultCollections, globals = defaultGlobals, pushSchema, autoGenerateTypes = true }: Options) {
  return buildConfig({
    admin: {
      user: 'users',
      // Thư mục Next giữ tên /admin cố định, còn đường dẫn admin thật bí mật nằm trong env,
      // nên Payload không tự suy ra được vị trí import map và phải chỉ rõ.
      meta: adminMeta,
      importMap: {
        baseDir: path.resolve(process.cwd(), 'src'),
        importMapFile: path.resolve(process.cwd(), 'src/app/(payload)/admin/importMap.js'),
      },
    },
    routes: { admin: getAdminRoute() },
    collections,
    globals,
    editor: lexicalEditor(),
    i18n: {
      supportedLanguages: { vi },
      fallbackLanguage: 'vi',
      translations: { vi: viTranslations },
    },
    localization: {
      locales: ['vi', 'zh'],
      defaultLocale: 'vi',
    },
    secret: requireEnv('PAYLOAD_SECRET'),
    db: postgresAdapter({
      pool: { connectionString: databaseUri },
      ...(pushSchema ? { push: true } : {}),
    }),
    sharp,
    typescript: { outputFile: path.resolve(process.cwd(), 'src/payload-types.ts'), autoGenerate: autoGenerateTypes },
  })
}
