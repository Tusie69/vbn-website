import { createPayloadConfig, requireEnv } from './payload-config-factory'

export default createPayloadConfig({ databaseUri: requireEnv('DATABASE_URI') })
