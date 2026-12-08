import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  labels: { singular: 'Người dùng', plural: 'Người dùng' },
  fields: [],
}
