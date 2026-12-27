import AddOutlinedIcon from '@mui/icons-material/AddOutlined'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import dayjs from 'dayjs'
import { useState } from 'react'

import { api } from '@/api/http'
import { queryClient } from '@/api/queryClient'
import { PageSkeleton, QueryView } from '@/components/feedback'
import {
  AppButton,
  AppChip,
  AppDialog,
  AppIconButton,
  AppPaper,
  AppSelect,
  AppSwitch,
  AppText,
  AppTextField,
  Grid,
  Stack,
  notify,
} from '@/components/ui'
import { blogKeys, useBlogPosts, type BlogPost } from '@/features/blog'
import { useDocumentTitle } from '@/hooks'

import { AdminPageHeader } from '../components/layout/AdminPageHeader'

type BlogForm = {
  id: string
  title: string
  excerpt: string
  content: string
  category: string
  tags: string
  authorName: string
  readingMinutes: string
  relatedCourseSlug: string
  relatedJobSector: '' | 'govt' | 'private'
  isFeatured: boolean
  status: 'draft' | 'published'
}

const EMPTY_FORM: BlogForm = {
  id: '',
  title: '',
  excerpt: '',
  content: '## Key Highlights\nWrite actionable steps here...',
  category: 'Exam Strategy',
  tags: 'Career, Guide',
  authorName: 'Dileep Kumar',
  readingMinutes: '5',
  relatedCourseSlug: '',
  relatedJobSector: '',
  isFeatured: false,
  status: 'published',
}

export function BlogAdminPage() {
  useDocumentTitle('Blog · Admin')
  const query = useBlogPosts()
  const [form, setForm] = useState<BlogForm | null>(null)
  const [saving, setSaving] = useState(false)

  const openEdit = async (post: BlogPost) => {
    try {
      const full = await api.get<BlogPost>(`/blog/${post.slug}`)
      setForm({
        id: full.id,
        title: full.title,
        excerpt: full.excerpt,
        content: full.content ?? '',
        category: full.category,
        tags: full.tags.join(', '),
        authorName: full.authorName,
        readingMinutes: String(full.readingMinutes),
        relatedCourseSlug: full.relatedCourseSlug ?? '',
        relatedJobSector: full.relatedJobSector ?? '',
        isFeatured: full.isFeatured,
        status: full.status,
      })
    } catch {
      notify.error('Could not load article content')
    }
  }

  const save = async () => {
    if (!form) return
    setSaving(true)
    try {
      const id = form.id || `blg_${Date.now()}`
      await api.put(`/admin/blog/${id}`, {
        title: form.title,
        excerpt: form.excerpt,
        content: form.content,
        category: form.category,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        authorName: form.authorName,
        readingMinutes: Number(form.readingMinutes) || 5,
        relatedCourseSlug: form.relatedCourseSlug || null,
        relatedJobSector: form.relatedJobSector || null,
        isFeatured: form.isFeatured,
        status: form.status,
      })
      await queryClient.invalidateQueries({ queryKey: blogKeys.all })
      notify.success('Blog article saved')
      setForm(null)
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not save article')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (post: BlogPost) => {
    try {
      await api.delete(`/admin/blog/${post.id}`)
      await queryClient.invalidateQueries({ queryKey: blogKeys.all })
      notify.success('Article deleted')
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not delete article')
    }
  }

  return (
    <Stack spacing={3}>
      <AdminPageHeader
        title="Blog Articles"
        subtitle="Publish SEO-ready guides, exam strategies, and career playbooks."
        actions={
          <AppButton
            variant="contained"
            startIcon={<AddOutlinedIcon />}
            onClick={() => setForm(EMPTY_FORM)}
          >
            New Article
          </AppButton>
        }
      />

      <QueryView query={query} loading={<PageSkeleton variant="list" />}>
        {(posts) => (
          <Stack spacing={1.5}>
            {posts.map((post) => (
              <AppPaper key={post.id} variant="outlined" sx={{ p: 2 }}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={2}
                  sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
                >
                  <Stack spacing={0.5}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <AppChip size="small" label={post.category} color="primary" />
                      <AppChip size="small" label={post.status} variant="outlined" />
                      <AppText variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {post.title}
                      </AppText>
                    </Stack>
                    <AppText variant="body2" color="text.secondary">
                      {post.views} views · {post.readingMinutes} min read ·{' '}
                      {dayjs(post.publishedAt).format('DD MMM YYYY')}
                    </AppText>
                  </Stack>

                  <Stack direction="row" spacing={1}>
                    <AppIconButton aria-label="Edit article" onClick={() => void openEdit(post)}>
                      <EditOutlinedIcon />
                    </AppIconButton>
                    <AppIconButton
                      aria-label="Delete article"
                      color="error"
                      onClick={() => void remove(post)}
                    >
                      <DeleteOutlinedIcon />
                    </AppIconButton>
                  </Stack>
                </Stack>
              </AppPaper>
            ))}
          </Stack>
        )}
      </QueryView>

      <AppDialog
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? 'Edit Article' : 'New Blog Article'}
        maxWidth="md"
        fullWidth
        actions={
          <>
            <AppButton onClick={() => setForm(null)}>Cancel</AppButton>
            <AppButton variant="contained" disabled={saving} onClick={() => void save()}>
              {saving ? 'Saving...' : 'Save Article'}
            </AppButton>
          </>
        }
      >
        {form ? (
          <Grid container spacing={2} sx={{ pt: 1 }}>
            <Grid size={{ xs: 12 }}>
              <AppTextField
                fullWidth
                label="Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <AppTextField
                fullWidth
                label="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <AppSelect<'draft' | 'published'>
                fullWidth
                label="Status"
                value={form.status}
                onChange={(status) => setForm({ ...form, status })}
                options={[
                  { value: 'published', label: 'Published' },
                  { value: 'draft', label: 'Draft' },
                ]}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <AppTextField
                fullWidth
                label="Author"
                value={form.authorName}
                onChange={(e) => setForm({ ...form, authorName: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <AppTextField
                fullWidth
                label="Tags (comma separated)"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <AppTextField
                fullWidth
                label="Excerpt (SEO meta description)"
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <AppTextField
                fullWidth
                multiline
                minRows={6}
                label="Content (use ## for section headings, - for bullets)"
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <AppSwitch
                label="Featured article"
                checked={form.isFeatured}
                onChange={(_, checked) => setForm({ ...form, isFeatured: checked })}
              />
            </Grid>
          </Grid>
        ) : null}
      </AppDialog>
    </Stack>
  )
}
