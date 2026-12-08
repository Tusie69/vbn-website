import type { CollectionConfig, GlobalConfig } from 'payload'
import { Achievements } from './achievements'
import { Home } from '../globals/home'
import { SiteSettings } from '../globals/site-settings'
import { Albums } from './albums'
import { Documents } from './documents'
import { JournalArticles } from './journal-articles'
import { JournalIssues } from './journal-issues'
import { Media } from './media'
import { Members } from './members'
import { Pages } from './pages'
import { Partners } from './partners'
import { Posts } from './posts'
import { Products } from './products'
import { Publications } from './publications'
import { Users } from './users'

export const collections: CollectionConfig[] = [
  Users,
  Media,
  Documents,
  Posts,
  JournalIssues,
  JournalArticles,
  Publications,
  Achievements,
  Members,
  Partners,
  Products,
  Albums,
  Pages,
]

export const globals: GlobalConfig[] = [Home, SiteSettings]
