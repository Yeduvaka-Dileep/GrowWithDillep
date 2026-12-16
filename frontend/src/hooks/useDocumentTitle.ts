import { useEffect } from 'react'

let siteName = ''

/** Called once by the site layout when the site config (brand name) is known. */
export function setDocumentTitleSiteName(name: string) {
  siteName = name
}

/** Sets the browser tab title: "Page · Site name". */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    const parts = [title, siteName].filter(Boolean)
    if (parts.length) document.title = parts.join(' · ')
  }, [title])
}
