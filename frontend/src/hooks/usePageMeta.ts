import { useEffect } from 'react'

export type PageMetaOptions = {
  description?: string
  canonicalPath?: string
  type?: 'website' | 'article'
  jsonLd?: Record<string, unknown> | null
}

function upsertMeta(attr: 'name' | 'property', key: string, content?: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!content) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = href
}

/**
 * Updates per-page SEO meta tags (description, canonical, Open Graph, Twitter Card) and optional
 * JSON-LD structured data for Google Search indexing & rich snippets.
 */
export function usePageMeta(title: string, options: PageMetaOptions = {}) {
  const { description, canonicalPath, type = 'website', jsonLd } = options
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    const origin = window.location.origin
    const canonical = canonicalPath
      ? `${origin}${canonicalPath}`
      : (window.location.href.split('?')[0] ?? origin)
    upsertCanonical(canonical)
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:url', canonical)
    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', title)

    if (description) {
      upsertMeta('name', 'description', description)
      upsertMeta('property', 'og:description', description)
      upsertMeta('name', 'twitter:description', description)
    }

    const existingScript = document.getElementById('page-jsonld')
    if (jsonLdString) {
      const script =
        existingScript instanceof HTMLScriptElement
          ? existingScript
          : document.createElement('script')
      script.id = 'page-jsonld'
      script.type = 'application/ld+json'
      script.textContent = jsonLdString
      if (!existingScript) document.head.appendChild(script)
    } else {
      existingScript?.remove()
    }

    return () => {
      document.getElementById('page-jsonld')?.remove()
    }
  }, [title, description, canonicalPath, type, jsonLdString])
}
