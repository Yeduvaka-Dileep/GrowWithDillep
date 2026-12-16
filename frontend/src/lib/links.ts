/** A full web address (`https://…`, `//…`), as opposed to a path inside this app. */
export const isExternalUrl = (to: string) => /^(https?:)?\/\//i.test(to)

/** Attributes for links that leave the app: a new tab, without access to this one. */
export const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' } as const

/** Opens an external address in a new tab of the same browser. */
export function openInNewTab(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}
