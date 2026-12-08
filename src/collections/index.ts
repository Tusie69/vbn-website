import type { CollectionConfig, GlobalConfig } from 'payload'
import { Media } from './media'
import { Users } from './users'

export const collections: CollectionConfig[] = [Users, Media]

export const globals: GlobalConfig[] = []
