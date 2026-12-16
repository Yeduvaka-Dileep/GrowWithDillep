import { saveFile } from '@/lib/download'

/**
 * Saves a **free** course file to the device from the signed download link the server gave
 * (`downloadUrl` of `/learn/:slug/lessons/:id`). The server never gives one for paid content.
 */
export function downloadLessonFile(downloadUrl: string, name: string): void {
  saveFile(downloadUrl, name)
}
