import SearchOffIcon from '@mui/icons-material/SearchOff'
import { useMemo, useState } from 'react'

import { requestBlob } from '@/api/http'
import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer } from '@/components/layout'
import { Carousel, Reveal } from '@/components/motion'
import { AppButton, AppText, Grid, notify } from '@/components/ui'
import { useRequireLogin } from '@/features/auth'
import { useDocumentTitle, useUrlFilters } from '@/hooks'
import { saveFile } from '@/lib/download'
import { toErrorMessage } from '@/lib/errors'
import { pluralize } from '@/lib/format'

import { PromptCard } from '../components/PromptCard'
import { PromptDialog } from '../components/PromptDialog'
import { PromptFilterBar } from '../components/PromptFilterBar'
import { PromptHero } from '../components/PromptHero'
import {
  useAllPrompts,
  usePromptActions,
  usePromptCategories,
  usePrompts,
} from '../hooks/usePrompts'
import type { AiTool, Prompt, PromptFilters, PromptFormat, PromptSort } from '../types'
import {
  AI_TOOL_LABEL,
  countByCategory,
  DEFAULT_PROMPT_FILTERS,
  PROMPT_FORMAT_LABEL,
  PROMPT_SORT_LABEL,
  promptVariables,
} from '../utils'

function parse(p: URLSearchParams): PromptFilters {
  const tool = p.get('tool') ?? ''
  const format = p.get('format') ?? ''
  const sort = p.get('sort') ?? ''
  return {
    q: p.get('q') ?? '',
    category: p.get('category') ?? '',
    tool: tool in AI_TOOL_LABEL ? (tool as AiTool) : '',
    format: format in PROMPT_FORMAT_LABEL ? (format as PromptFormat) : '',
    sort: sort in PROMPT_SORT_LABEL ? (sort as PromptSort) : 'popular',
  }
}

/**
 * `/prompts` — free AI prompts for everyone, managed by the admin and co-admins. Search and filters
 * live in the URL. Visitors can browse everything; copying, filling in or opening a prompt asks
 * them to log in first.
 */
export function PromptStudioPage() {
  useDocumentTitle('Prompt studio')
  const { filters, update, reset, search, setSearch, isFiltered } = useUrlFilters({
    defaults: DEFAULT_PROMPT_FILTERS,
    parse,
    searchKey: 'q',
  })
  const query = usePrompts(filters)
  const all = useAllPrompts().data
  const categories = usePromptCategories().data ?? []
  const { copy, markUsed } = usePromptActions()
  const { guard } = useRequireLogin()
  const [open, setOpen] = useState<Prompt | null>(null)

  const published = useMemo(() => (all ?? []).filter((p) => p.status === 'published'), [all])
  const counts = useMemo(() => countByCategory(published), [published])
  const featured = published.filter((p) => p.isFeatured)
  const categoryOf = (p: Prompt) => categories.find((c) => c.id === p.categoryId)

  const handleCopy = guard((prompt: Prompt) => {
    if (promptVariables(prompt.body).length > 0) setOpen(prompt)
    else void copy(prompt, prompt.body)
  })
  const handleOpen = guard((prompt: Prompt) => setOpen(prompt))
  const handleDownload = guard((prompt: Prompt) => {
    markUsed(prompt)
    requestBlob(`/prompts/${encodeURIComponent(prompt.id)}/file`)
      .then((url) => {
        saveFile(url, prompt.fileName ?? `${prompt.title}.pdf`)
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      })
      .catch((error: unknown) => notify.error(toErrorMessage(error)))
  })
  const card = (prompt: Prompt) => (
    <PromptCard
      prompt={prompt}
      category={categoryOf(prompt)}
      onCopy={handleCopy}
      onOpen={handleOpen}
    />
  )

  return (
    <PageContainer maxWidth="xl">
      <PromptHero
        search={search}
        onSearchChange={setSearch}
        stats={{
          prompts: published.length,
          categories: Object.keys(counts).length,
          uses: published.reduce((sum, p) => sum + p.uses, 0),
        }}
      />
      {!isFiltered && featured.length > 0 ? (
        <Reveal>
          <AppText variant="h5" component="h2" sx={{ mb: 2 }}>
            ★ Featured prompts
          </AppText>
          <Carousel
            label="Featured prompts"
            perView={{ xs: 1, sm: 2, lg: 3 }}
            autoplayMs={6000}
            slides={featured.map((p) => ({ key: p.id, node: card(p) }))}
          />
        </Reveal>
      ) : null}
      <AppText variant="h5" component="h2" sx={{ mt: 4, mb: 2 }}>
        Browse all prompts
      </AppText>
      <PromptFilterBar
        filters={filters}
        categories={categories}
        counts={counts}
        isFiltered={isFiltered}
        onChange={update}
        onReset={reset}
      />
      <QueryView
        query={query}
        loading={<PageSkeleton variant="grid" />}
        isEmpty={(list) => list.length === 0}
        empty={
          <EmptyState
            icon={<SearchOffIcon fontSize="inherit" />}
            title="No prompts match"
            description="Try another word or clear the filters."
            action={
              <AppButton variant="outlined" onClick={reset}>
                Clear filters
              </AppButton>
            }
          />
        }
      >
        {(list) => (
          <>
            <AppText variant="body2" color="text.secondary" sx={{ mb: 2 }} role="status">
              {pluralize(list.length, 'prompt')}
            </AppText>
            <Grid container spacing={2.5}>
              {list.map((prompt) => (
                <Grid key={prompt.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  {card(prompt)}
                </Grid>
              ))}
            </Grid>
          </>
        )}
      </QueryView>
      {open ? (
        <PromptDialog
          prompt={open}
          category={categoryOf(open)}
          onCopy={(prompt, text) => void copy(prompt, text)}
          onDownload={handleDownload}
          onOpenLink={(prompt) => {
            markUsed(prompt)
            if (prompt.linkUrl) window.open(prompt.linkUrl, '_blank', 'noopener,noreferrer')
          }}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </PageContainer>
  )
}
