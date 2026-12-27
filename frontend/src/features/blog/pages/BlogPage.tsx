import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined'
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined'
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import {
  AppButton,
  AppCard,
  AppChip,
  AppHeading,
  AppPaper,
  AppSearchField,
  AppText,
  Box,
  CardActions,
  CardContent,
  Divider,
  Grid,
  Stack,
  alpha,
} from '@/components/ui'
import { useDocumentTitle, usePageMeta } from '@/hooks'

import { useBlogPosts } from '../hooks/useBlog'

export function BlogPage() {
  useDocumentTitle('Blog — Exam Guides, Career & AI')
  usePageMeta('Blog — Exam Guides, Career Playbooks & AI Tips', {
    description:
      'Actionable study plans, off-campus job strategies, resume checklists, and AI prompt frameworks.',
    canonicalPath: '/blog',
  })

  const query = useBlogPosts()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const p of query.data ?? []) set.add(p.category)
    return Array.from(set).sort()
  }, [query.data])

  return (
    <PageContainer>
      <PageHeader
        title="Blog & Preparation Guides"
        subtitle="Practical study roadmaps, off-campus job strategies, resume playbooks, and AI workflows."
      />

      <AppPaper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, mb: 3 }}>
        <Stack spacing={2}>
          <AppSearchField
            fullWidth
            size="small"
            placeholder="Search guides, SSC CGL, off-campus, resume, AI prompts..."
            value={search}
            onChange={setSearch}
          />
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            <AppChip
              label="All Articles"
              clickable
              color={category === '' ? 'primary' : 'default'}
              variant={category === '' ? 'filled' : 'outlined'}
              onClick={() => setCategory('')}
            />
            {categories.map((cat) => (
              <AppChip
                key={cat}
                label={cat}
                clickable
                color={category === cat ? 'primary' : 'default'}
                variant={category === cat ? 'filled' : 'outlined'}
                onClick={() => setCategory(cat)}
              />
            ))}
          </Stack>
        </Stack>
      </AppPaper>

      <QueryView query={query} loading={<PageSkeleton variant="grid" count={6} />}>
        {(posts) => {
          const q = search.trim().toLowerCase()
          const filtered = posts.filter((p) => {
            if (category && p.category !== category) return false
            if (q) {
              const hay = [p.title, p.excerpt, p.category, p.authorName, ...p.tags]
                .join(' ')
                .toLowerCase()
              if (!hay.includes(q)) return false
            }
            return true
          })

          if (filtered.length === 0) {
            return (
              <EmptyState
                icon={<ArticleOutlinedIcon />}
                title="No articles match"
                description="Try another search term or view all categories."
                action={
                  <AppButton
                    variant="outlined"
                    onClick={() => {
                      setSearch('')
                      setCategory('')
                    }}
                  >
                    Show all articles
                  </AppButton>
                }
              />
            )
          }

          return (
            <Grid container spacing={2.5}>
              {filtered.map((post) => (
                <Grid key={post.id} size={{ xs: 12, md: 6, lg: 4 }}>
                  <AppCard
                    variant="outlined"
                    sx={(theme) => ({
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      borderColor: post.isFeatured
                        ? alpha(theme.palette.primary.main, 0.45)
                        : 'divider',
                      transition: 'transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        borderColor: 'primary.main',
                        boxShadow: theme.shadows[4],
                      },
                    })}
                  >
                    <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
                        <AppChip size="small" label={post.category} color="primary" variant="outlined" />
                        {post.isFeatured ? (
                          <AppChip
                            size="small"
                            icon={<AutoAwesomeOutlinedIcon />}
                            label="Featured"
                            color="secondary"
                          />
                        ) : null}
                        <Box sx={{ flexGrow: 1 }} />
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                          <VisibilityOutlinedIcon sx={{ fontSize: 15, color: 'text.secondary' }} />
                          <AppText variant="caption" color="text.secondary">
                            {post.views.toLocaleString()}
                          </AppText>
                        </Stack>
                      </Stack>

                      <AppHeading level={2} look="h6" sx={{ lineHeight: 1.35 }}>
                        {post.title}
                      </AppHeading>

                      <AppText variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                        {post.excerpt}
                      </AppText>

                      <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.5, mt: 'auto' }}>
                        {post.tags.slice(0, 3).map((t) => (
                          <AppChip key={t} size="small" label={`#${t}`} variant="outlined" />
                        ))}
                      </Stack>
                    </CardContent>

                    <Divider />
                    <CardActions sx={{ px: 2, py: 1.25, justifyContent: 'space-between' }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <MenuBookOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <AppText variant="caption" color="text.secondary">
                          {post.readingMinutes} min read · {dayjs(post.publishedAt).format('DD MMM')}
                        </AppText>
                      </Stack>
                      <AppButton size="small" variant="contained" to={`/blog/${post.slug}`}>
                        Read Guide
                      </AppButton>
                    </CardActions>
                  </AppCard>
                </Grid>
              ))}
            </Grid>
          )
        }}
      </QueryView>
    </PageContainer>
  )
}
