import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Card,
  Paper,
  Tab,
  Tabs,
  type AccordionProps,
  type CardProps,
  type PaperProps,
  type TabsProps,
} from '@mui/material'
import type { ReactNode } from 'react'

export type AppCardProps = CardProps

/** Card surface. Border, radius and elevation come from the theme. */
export function AppCard(props: AppCardProps) {
  return <Card {...props} />
}

export type AppPaperProps = PaperProps

export function AppPaper(props: AppPaperProps) {
  return <Paper {...props} />
}

export type AppAccordionProps = Omit<AccordionProps, 'children' | 'title'> & {
  title: ReactNode
  children: ReactNode
}

/** Expandable panel with a title row and an expand icon. */
export function AppAccordion({ title, children, ...rest }: AppAccordionProps) {
  return (
    <Accordion {...rest}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>{title}</AccordionSummary>
      <AccordionDetails>{children}</AccordionDetails>
    </Accordion>
  )
}

export type AppTab<V extends string = string> = { value: V; label: ReactNode; disabled?: boolean }

export type AppTabsProps<V extends string = string> = Omit<TabsProps, 'value' | 'onChange'> & {
  value: V
  tabs: readonly AppTab<V>[]
  onChange: (value: V) => void
}

/** Tabs that scroll on small screens. Keep the selected tab in the URL (`?tab=`). */
export function AppTabs<V extends string = string>({
  value,
  tabs,
  onChange,
  ...rest
}: AppTabsProps<V>) {
  return (
    <Tabs
      value={value}
      onChange={(_, next: V) => onChange(next)}
      variant="scrollable"
      allowScrollButtonsMobile
      {...rest}
    >
      {tabs.map((tab) => (
        <Tab key={tab.value} value={tab.value} label={tab.label} disabled={tab.disabled} />
      ))}
    </Tabs>
  )
}
