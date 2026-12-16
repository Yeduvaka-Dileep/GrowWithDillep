import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined'

import { CoverImage } from '@/components/media'
import { AppCard, AppChip, AppLink, AppText, Box, CardContent, Stack } from '@/components/ui'
import { WishlistButton } from '@/features/cart'
import { AccessBadge, useAccess } from '@/features/library'

import type { Course, LessonKind, Price } from '../../types'
import { courseTarget, isFreeCourse, LESSON_KIND_LABEL, resourceCounts } from '../../utils'
import { CourseMeta, CourseRating } from '../CourseMeta'
import { PriceTag } from '../PriceTag'

export type CourseCardProps = {
  course: Course
  categoryName?: string
  /** Lowest price that unlocks the course ("From ₹…"); omitted for free courses. */
  fromPrice?: Price
  /** Heading level of the title inside the surrounding page. */
  headingLevel?: 'h2' | 'h3'
}

/**
 * Course summary for grids. The whole card is clickable through the title link ("stretched link"),
 * so there is one link per card for screen readers.
 */
export function CourseCard({
  course,
  categoryName,
  fromPrice,
  headingLevel = 'h3',
}: CourseCardProps) {
  const access = useAccess(courseTarget(course))
  const isFree = isFreeCourse(course)
  const showPrice = !isFree && fromPrice && !access?.canView
  const kinds = Object.keys(resourceCounts(course)) as LessonKind[]

  return (
    <AppCard
      sx={{
        position: 'relative',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 150ms ease, box-shadow 150ms ease',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
        '&:focus-within': { outline: 2, outlineColor: 'primary.main', outlineStyle: 'solid' },
      }}
    >
      <CoverImage
        src={course.imageUrl}
        seed={course.id}
        placeholder={<SchoolOutlinedIcon fontSize="inherit" />}
      />
      {access?.canView || isFree ? null : (
        // Above the card's stretched link, so the heart is its own button.
        <Box
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 1,
            bgcolor: 'background.paper',
            borderRadius: '50%',
            boxShadow: 1,
          }}
        >
          <WishlistButton size="small" courseId={course.id} courseTitle={course.title} />
        </Box>
      )}
      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}
        >
          {categoryName ? (
            <AppText variant="overline" color="primary" sx={{ lineHeight: 1.5 }}>
              {categoryName}
            </AppText>
          ) : null}
          {course.status === 'draft' ? (
            <AppChip size="small" label="Draft" color="warning" />
          ) : null}
        </Stack>
        <AppText variant="h6" component={headingLevel}>
          <AppLink
            to={`/courses/${course.slug}`}
            color="inherit"
            underline="none"
            sx={{
              '&::after': { content: '""', position: 'absolute', inset: 0 },
              '&:focus-visible': { outline: 'none' },
            }}
          >
            {course.title}
          </AppLink>
        </AppText>
        <AppText
          variant="body2"
          color="text.secondary"
          sx={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {course.subtitle}
        </AppText>
        <CourseRating course={course} />
        <CourseMeta course={course} />
        {isFree && kinds.length > 0 ? (
          <AppText variant="caption" color="text.secondary">
            Includes: {kinds.map((k) => LESSON_KIND_LABEL[k]).join(' · ')}
          </AppText>
        ) : null}
        <Stack
          direction="row"
          spacing={1}
          sx={{
            mt: 'auto',
            pt: 1,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            rowGap: 1,
          }}
        >
          {showPrice ? (
            <PriceTag
              prefix="From"
              amountPaise={fromPrice.amountPaise}
              compareAtPaise={fromPrice.compareAtPaise}
            />
          ) : isFree ? (
            <AppChip size="small" color="success" label="Free · download & print" />
          ) : (
            <span />
          )}
          {isFree ? null : <AccessBadge access={access} />}
        </Stack>
      </CardContent>
    </AppCard>
  )
}
