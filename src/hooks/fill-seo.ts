import type { CollectionBeforeChangeHook } from 'payload'
import { META_DESCRIPTION_MAX, META_TITLE_MAX } from '../fields/seo'

function blank(value: unknown): boolean {
  return typeof value !== 'string' || value.trim() === ''
}

function text(value: unknown, max: number): string | undefined {
  if (blank(value)) return undefined
  return (value as string).trim().slice(0, max)
}

export const fillSeoDefaults: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const seo = { ...(data.seo ?? {}) }

  if (blank(seo.metaTitle)) {
    seo.metaTitle = text(data.title ?? originalDoc?.title, META_TITLE_MAX)
  }
  if (blank(seo.metaDescription)) {
    seo.metaDescription = text(data.excerpt ?? originalDoc?.excerpt, META_DESCRIPTION_MAX)
  }

  return { ...data, seo }
}
