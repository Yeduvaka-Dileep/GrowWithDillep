import { useCallback, useState } from 'react'

const KEY = 'admin.sidebar.collapsed'

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Whether the desktop sidebar shows icons only. A UI preference of this browser, so it lives in
 * localStorage (not Redux, not the server) and survives reloads.
 */
export function useNavCollapsed() {
  const [collapsed, setCollapsed] = useState(read)
  const toggle = useCallback(() => {
    setCollapsed((value) => {
      try {
        localStorage.setItem(KEY, value ? '0' : '1')
      } catch {
        // Private mode: the choice simply is not remembered.
      }
      return !value
    })
  }, [])
  return { collapsed, toggle }
}
