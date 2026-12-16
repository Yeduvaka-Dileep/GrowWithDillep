import { useEffect } from 'react'

import type { SiteConfig } from '../types'

function setLink(rel: string, href: string | null) {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!href) {
    link?.remove()
    return
  }
  if (!link) {
    link = document.createElement('link')
    link.rel = rel
    document.head.appendChild(link)
  }
  link.href = href
}

function setMeta(attribute: 'name' | 'property', key: string, content: string | null) {
  let meta = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!content) {
    meta?.remove()
    return
  }
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute(attribute, key)
    document.head.appendChild(meta)
  }
  meta.content = content
}

/** Keeps the favicon and search/share tags in `<head>` in step with the admin's settings. */
export function useSiteHead(config: SiteConfig | undefined) {
  const favicon = config?.brand.favicon?.url ?? null
  const { title, description, shareImage } = config?.seo ?? {
    title: '',
    description: '',
    shareImage: null,
  }
  useEffect(() => {
    if (!config) return
    setLink('icon', favicon)
    setMeta('name', 'description', description || null)
    setMeta('property', 'og:title', title || null)
    setMeta('property', 'og:description', description || null)
    setMeta('property', 'og:image', shareImage?.url ?? null)
  }, [config, favicon, title, description, shareImage])
}
