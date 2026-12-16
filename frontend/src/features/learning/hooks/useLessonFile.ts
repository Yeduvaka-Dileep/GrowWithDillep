import { useQuery } from '@tanstack/react-query'

import { api } from '@/api/http'

/** What `GET /learn/:slug/lessons/:lessonId` returns when the lesson may be opened. */
export type LessonOpen = {
  canOpen: true
  kind: string
  isProtected: boolean
  canDownload: boolean
  canPrint: boolean
  text: string | null
  /** Signed link, valid for 5 minutes. */
  fileUrl: string | null
  downloadUrl: string | null
  /** A video lesson that plays from YouTube (then there is no file). */
  youtubeId: string | null
  watermark: { email: string; phone: string | null } | null
}

/**
 * Asks the server for one lesson: it checks access again and answers with short-lived signed
 * links to the file (never a storage path). Links expire after 5 minutes, so the answer is
 * refreshed every 4.
 */
export function useLessonFile(slug: string, lessonId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['learn', slug, lessonId],
    queryFn: ({ signal }) =>
      api.get<LessonOpen>(
        `/learn/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}`,
        signal,
      ),
    enabled,
    staleTime: 4 * 60_000,
    refetchInterval: 4 * 60_000,
    retry: false,
  })
}
