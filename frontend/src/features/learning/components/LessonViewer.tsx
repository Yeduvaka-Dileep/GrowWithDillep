import { YouTubePlayer } from '@/components/media'
import { AppText, Box, Stack } from '@/components/ui'
import { LESSON_KIND_LABEL, LessonKindIcon, type Lesson } from '@/features/catalog'

import { fileSizeLabel } from '../utils'

export type LessonViewerProps = {
  lesson: Lesson
  /** Paid content: media players hide their download controls. */
  isProtected: boolean
  /** Signed link from `/learn/:slug/lessons/:id` (5 minutes); `null` while loading or if no file. */
  fileUrl: string | null
  /** Set when the lesson's video plays from YouTube. */
  youtubeId?: string | null
}

function Stage({ lesson, note }: { lesson: Lesson; note: string }) {
  return (
    <Stack
      spacing={1.5}
      sx={{
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        aspectRatio: { xs: '4 / 3', sm: '16 / 9' },
        p: 3,
        borderRadius: 2,
        bgcolor: 'action.hover',
      }}
    >
      <LessonKindIcon kind={lesson.kind} sx={{ fontSize: 56, color: 'primary.main' }} />
      <AppText variant="subtitle1">{lesson.title}</AppText>
      <AppText variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
        {note}
      </AppText>
    </Stack>
  )
}

/** A PDF in the browser's viewer (paid: no toolbar, so no download or print button). */
function PdfFrame({
  lesson,
  url,
  isProtected,
}: {
  lesson: Lesson
  url: string
  isProtected: boolean
}) {
  return (
    <Box
      component="iframe"
      title={lesson.title}
      src={isProtected ? `${url}#toolbar=0&navpanes=0` : url}
      sx={{ width: '100%', height: { xs: '70vh', md: '80vh' }, border: 0, borderRadius: 2 }}
    />
  )
}

/**
 * Shows one lesson from the server's signed link. Paid media hide their download controls and
 * sit inside the watermark frame; documents the browser cannot show (Word, slides) are described
 * and, for free resources, downloaded.
 */
export function LessonViewer({ lesson, isProtected, fileUrl: url, youtubeId }: LessonViewerProps) {
  const fileNote = lesson.file
    ? `${lesson.file.name} · ${fileSizeLabel(lesson.file.sizeBytes)}`
    : ''
  const blockMenu = isProtected
    ? (e: { preventDefault: () => void }) => e.preventDefault()
    : undefined

  if (!isProtected && lesson.kind !== 'article' && !lesson.file && !url && !youtubeId) {
    return <Stage lesson={lesson} note="Nothing has been added to this lesson yet." />
  }

  switch (lesson.kind) {
    case 'video':
      if (youtubeId)
        return <YouTubePlayer key={lesson.id} videoId={youtubeId} title={lesson.title} />
      return url ? (
        <Box
          component="video"
          src={url}
          controls
          controlsList={isProtected ? 'nodownload noremoteplayback' : undefined}
          disablePictureInPicture={isProtected}
          onContextMenu={blockMenu}
          sx={{ width: '100%', borderRadius: 2, bgcolor: 'common.black' }}
        />
      ) : (
        <Stage
          lesson={lesson}
          note={
            isProtected
              ? 'The video is not available yet. Please check back soon.'
              : `${fileNote}. Download it to watch offline.`
          }
        />
      )
    case 'audio':
      return url ? (
        <Box
          component="audio"
          src={url}
          controls
          controlsList={isProtected ? 'nodownload' : undefined}
          onContextMenu={blockMenu}
          sx={{ width: '100%' }}
        />
      ) : (
        <Stage
          lesson={lesson}
          note={
            isProtected
              ? 'The audio is not available yet. Please check back soon.'
              : `${fileNote}. Download it to listen offline.`
          }
        />
      )
    case 'image':
      return url ? (
        <Box
          component="img"
          src={url}
          alt={lesson.title}
          draggable={!isProtected}
          sx={{ width: '100%', height: 'auto', borderRadius: 2 }}
        />
      ) : (
        <Stage lesson={lesson} note={fileNote || 'Image'} />
      )
    case 'pdf':
      return url ? (
        <PdfFrame lesson={lesson} url={url} isProtected={isProtected} />
      ) : (
        <Stage lesson={lesson} note={fileNote || 'PDF'} />
      )
    case 'document':
      return (
        <Stage
          lesson={lesson}
          note={
            isProtected
              ? `${fileNote}. This document opens in your account only.`
              : `${fileNote}. Download it to open on your device.`
          }
        />
      )
    case 'article':
      return (
        <Stack spacing={2} component="article">
          {(lesson.text ?? '').split(/\n\s*\n/).map((paragraph) => (
            <AppText key={paragraph}>{paragraph}</AppText>
          ))}
        </Stack>
      )
    case 'file':
      return (
        <Stage
          lesson={lesson}
          note={
            isProtected
              ? `${LESSON_KIND_LABEL.file}: ${fileNote}. Paid course files stay in your account.`
              : `${fileNote}. Download it to open on your device.`
          }
        />
      )
  }
}
