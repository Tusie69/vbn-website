import type { CollectionConfig, GlobalConfig } from 'payload'
import { Achievements } from './achievements'
import { Albums } from './albums'
import { Media } from './media'
import { Posts } from './posts'
import { Users } from './users'

export const collections: CollectionConfig[] = [Users, Media, Posts, Achievements, Albums]

export const globals: GlobalConfig[] = []
