import { Typography, type TypographyProps } from '@mui/material'

export type AppTextProps = TypographyProps

/** Body text. Defaults to `body1`; pick other variants via props. */
export function AppText(props: AppTextProps) {
  return <Typography {...props} />
}

type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

export type AppHeadingProps = Omit<TypographyProps, 'variant'> & {
  /** Semantic heading level (h1–h6). */
  level: 1 | 2 | 3 | 4 | 5 | 6
  /** Visual size, if it should differ from the semantic level. */
  look?: HeadingTag
}

/** A heading whose semantic level and visual size can differ (keeps the page outline correct). */
export function AppHeading({ level, look, ...rest }: AppHeadingProps) {
  const tag = `h${level}` as HeadingTag
  return <Typography component={tag} variant={look ?? tag} {...rest} />
}
