import { notify } from '@/components/ui'

/** Copies text and shows a small toast ("Copied to clipboard"), or an error if the browser refuses. */
export async function copyToClipboard(
  text: string,
  message = 'Copied to clipboard',
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    notify.success(message)
    return true
  } catch {
    notify.error('Could not copy. Select the text and copy it.')
    return false
  }
}
