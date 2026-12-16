import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked'

import { AppChip, AppText, Box, Stack } from '@/components/ui'
import { formatDate } from '@/lib/format'

import type { Price, Product } from '../types'
import { validityLabel } from '../utils'
import { PriceTag } from './PriceTag'

export type PlanSelectorProps = {
  products: readonly Product[]
  selectedPriceId: string | undefined
  onSelect: (priceId: string) => void
}

/** Radio-card list of the course's plans (every price of the products that unlock it). */
export function PlanSelector({ products, selectedPriceId, onSelect }: PlanSelectorProps) {
  return (
    <Stack spacing={2} role="radiogroup" aria-label="Choose a plan">
      {products.map((product) => (
        <Stack key={product.id} spacing={1}>
          {product.prices.map((price) => (
            <PlanOption
              key={price.id}
              price={price}
              isSelected={price.id === selectedPriceId}
              onSelect={() => onSelect(price.id)}
            />
          ))}
        </Stack>
      ))}
    </Stack>
  )
}

function PlanOption({
  price,
  isSelected,
  onSelect,
}: {
  price: Price
  isSelected: boolean
  onSelect: () => void
}) {
  return (
    <Box
      component="button"
      type="button"
      role="radio"
      aria-checked={isSelected}
      onClick={onSelect}
      sx={(theme) => {
        const palette = (theme.vars ?? theme).palette
        return {
          all: 'unset',
          boxSizing: 'border-box',
          cursor: 'pointer',
          display: 'flex',
          gap: 1.5,
          alignItems: 'flex-start',
          width: '100%',
          p: 1.5,
          borderRadius: 1,
          border: `${isSelected ? 2 : 1}px solid`,
          borderColor: isSelected ? palette.primary.main : palette.divider,
          bgcolor: isSelected ? palette.action.selected : 'transparent',
          '&:hover': { borderColor: palette.primary.main },
          '&:focus-visible': { outline: `2px solid ${palette.primary.main}`, outlineOffset: 2 },
        }
      }}
    >
      <Box sx={{ color: isSelected ? 'primary.main' : 'text.secondary', pt: 0.25 }} aria-hidden>
        {isSelected ? <CheckCircleIcon /> : <RadioButtonUncheckedIcon />}
      </Box>
      <Stack spacing={0.25} sx={{ flexGrow: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <AppText variant="subtitle2" component="span">
            {price.label}
          </AppText>
          {price.isRecommended ? (
            <AppChip size="small" color="primary" label="Best value" sx={{ height: 20 }} />
          ) : null}
        </Stack>
        <AppText variant="caption" color="text.secondary" component="span">
          {price.fixedEndsAt
            ? `Access until ${formatDate(price.fixedEndsAt)}`
            : validityLabel(price)}
        </AppText>
        <PriceTag amountPaise={price.amountPaise} compareAtPaise={price.compareAtPaise} />
      </Stack>
    </Box>
  )
}
