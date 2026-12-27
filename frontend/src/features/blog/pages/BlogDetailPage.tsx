import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined'
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined'
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined'
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import dayjs from 'dayjs'
import { useMemo } from 'react'
import { useParams } from 'react-router'

import { PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer } from '@/components/layout'
import {
  AppButton,
  AppChip,
  AppHeading,
  AppPaper,
  AppText,
  Box,
  Divider,
  Grid,
  Stack,
} from '@/components/ui'
import { useDocumentTitle, usePageMeta } from '@/hooks'
import { copyToClipboard } from '@/lib/clipboard'

import { useBlogPost } from '../hooks/useBlog'

type ContentBlock =
  | { type: 'heading'; id: string; text: string }
  | { type: 'bullet'; text: string }
  | { type: 'paragraph'; text: string }

function parseContent(raw: string): ContentBlock[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      if (line.startsWith('## ')) {
        const text = line.slice(3).trim()
        const id = `sec-${index}-${text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        return { type: 'heading' as const, id, text }
      }
      if (line.startsWith('- ')) {
        return { type: 'bullet' as const, text: line.slice(2).trim() }
      }
      return { type: 'paragraph' as const, text: line }
    })
}

export function BlogDetailPage() {
  const { slug = '' } = useParams()
  const query = useBlogPost(slug)
  const post = query.data

  useDocumentTitle(post?.title ?? 'Blog Article')
  usePageMeta(post?.title ?? 'Blog Article', {
    description: post?.excerpt,
    canonicalPath: post ? `/blog/${post.slug}` : undefined,
    type: 'article',
    jsonLd: post
      ? {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.excerpt,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          author: { '@type': 'Person', name: post.authorName },
        }
      : null,
  })

  const blocks = useMemo(() => parseContent(post?.content ?? ''), [post?.content])
  const headings = useMemo(() => blocks.filter((b) => b.type === 'heading'), [blocks])
  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''

  return (
    <PageContainer maxWidth="lg">
      <Box sx={{ mb: 2 }}>
        <AppButton variant="text" startIcon={<ArrowBackOutlinedIcon />} to="/blog">
          Back to all guides
        </AppButton>
      </Box>

      <QueryView query={query} loading={<PageSkeleton variant="detail" />}>
        {(item) => (
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 8 }}>
              <AppPaper variant="outlined" sx={{ p: { xs: 2.5, md: 4 } }}>
                <Stack spacing={2.5}>
                  <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
                    <AppChip label={item.category} color="primary" />
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                      <MenuBookOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <AppText variant="caption" color="text.secondary">
                        {item.readingMinutes} min read
                      </AppText>
                    </Stack>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                      <VisibilityOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <AppText variant="caption" color="text.secondary">
                        {item.views.toLocaleString()} views
                      </AppText>
                    </Stack>
                  </Stack>

                  <AppHeading level={1} look="h3" sx={{ lineHeight: 1.25 }}>
                    {item.title}
                  </AppHeading>

                  <AppText variant="subtitle1" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                    {item.excerpt}
                  </AppText>

                  <AppText variant="caption" color="text.secondary">
                    By {item.authorName} · Published {dayjs(item.publishedAt).format('DD MMM YYYY')}
                  </AppText>

                  <Divider />

                  <Stack spacing={2}>
                    {blocks.map((block, i) => {
                      if (block.type === 'heading') {
                        return (
                          <AppHeading key={block.id} id={block.id} level={2} look="h5" sx={{ pt: 1 }}>
                            {block.text}
                          </AppHeading>
                        )
                      }
                      if (block.type === 'bullet') {
                        return (
                          <Box
                            key={i}
                            sx={{
                              pl: 2,
                              borderLeft: 3,
                              borderColor: 'primary.main',
                            }}
                          >
                            <AppText variant="body1" sx={{ lineHeight: 1.7 }}>
                              {block.text}
                            </AppText>
                          </Box>
                        )
                      }
                      return (
                        <AppText key={i} variant="body1" sx={{ lineHeight: 1.75 }}>
                          {block.text}
                        </AppText>
                      )
                    })}
                  </Stack>

                  <Divider />

                  <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                    {item.tags.map((t) => (
                      <AppChip key={t} size="small" label={`#${t}`} variant="outlined" />
                    ))}
                  </Stack>

                  <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1 }}>
                    <AppButton
                      variant="outlined"
                      startIcon={<ContentCopyOutlinedIcon />}
                      onClick={() => void copyToClipboard(shareUrl, 'Article link copied!')}
                    >
                      Copy Link
                    </AppButton>
                    <AppButton
                      variant="contained"
                      startIcon={<ShareOutlinedIcon />}
                      onClick={() =>
                        window.open(
                          `https://wa.me/?text=${encodeURIComponent(`${item.title} - ${shareUrl}`)}`,
                          '_blank',
                          'noopener,noreferrer',
                        )
                      }
                    >
                      Share on WhatsApp
                    </AppButton>
                  </Stack>
                </Stack>
              </AppPaper>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Stack spacing={2.5} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
                {headings.length > 0 ? (
                  <AppPaper variant="outlined" sx={{ p: 2.5 }}>
                    <AppText variant="subtitle1" sx={{ mb: 1.5, fontWeight: 700 }}>
                      In this guide
                    </AppText>
                    <Stack spacing={1}>
                      {headings.map((h) => (
                        <AppButton
                          key={h.id}
                          variant="text"
                          size="small"
                          href={`#${h.id}`}
                          sx={{ justifyContent: 'flex-start', textAlign: 'left' }}
                        >
                          {h.text}
                        </AppButton>
                      ))}
                    </Stack>
                  </AppPaper>
                ) : null}

                <AppPaper variant="outlined" sx={{ p: 2.5 }}>
                  <AppText variant="subtitle1" sx={{ mb: 1, fontWeight: 700 }}>
                    Next Steps
                  </AppText>
                  <AppText variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Turn this guide into action with our latest job alerts and preparation courses.
                  </AppText>
                  <Stack spacing={1.25}>
                    {item.relatedCourseSlug ? (
                      <AppButton variant="contained" to={`/courses/${item.relatedCourseSlug}`}>
                        View Recommended Course
                      </AppButton>
                    ) : (
                      <AppButton variant="contained" to="/courses">
                        Explore Courses
                      </AppButton>
                    )}
                    <AppButton
                      variant="outlined"
                      to={
                        item.relatedJobSector
                          ? `/jobs?sector=${item.relatedJobSector}`
                          : '/jobs'
                      }
                    >
                      Browse {item.relatedJobSector === 'govt' ? 'Govt ' : item.relatedJobSector === 'private' ? 'Private ' : ''}Job Notifications
                    </AppButton>
                  </Stack>
                </AppPaper>
              </Stack>
            </Grid>
          </Grid>
        )}
      </QueryView>
    </PageContainer>
  )
}
