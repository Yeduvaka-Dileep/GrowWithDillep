import { zodResolver } from '@hookform/resolvers/zod'
import { useController, useForm, useWatch } from 'react-hook-form'

import { AppButton, AppDialog, Grid, InputAdornment, Stack } from '@/components/ui'
import { FormSelect, FormSwitch, FormTextField } from '@/components/ui/form'
import type { Coupon } from '@/features/checkout'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useAccounts, useAdminProducts } from '../../hooks/useAdminData'
import { saveCoupon } from '../../store/commands/offerCommands'
import { MultiSelectList } from '../common/MultiSelectList'
import { couponSchema, toCouponDraft, toCouponForm, type CouponFormValues } from './couponSchema'

export type CouponDialogProps = {
  /** `null` creates a new offer. */
  coupon: Coupon | null
  /** Starting values for a new offer, e.g. the user it was created for. */
  preset?: Partial<CouponFormValues>
  onClose: () => void
}

/** Create or edit an offer: the code, the discount, who can use it, for what and when. */
export function CouponDialog({ coupon, preset, onClose }: CouponDialogProps) {
  const products = useAdminProducts().data ?? []
  const accounts = useAccounts().data ?? []
  const save = useAdminCommand(saveCoupon, (c) => `Offer ${c.code} saved.`)
  const { control, handleSubmit } = useForm<CouponFormValues>({
    resolver: zodResolver(couponSchema),
    defaultValues: toCouponForm(coupon, preset),
  })
  const discountType = useWatch({ control, name: 'discountType' })
  const { field: productIds } = useController({ control, name: 'productIds' })
  const { field: userIds } = useController({ control, name: 'userIds' })

  const onSubmit = handleSubmit(async (values) => {
    const outcome = await save.mutateAsync(toCouponDraft(coupon?.id ?? null, values))
    if (outcome.ok) onClose()
  })

  return (
    <AppDialog
      open
      onClose={onClose}
      title={coupon ? `Edit offer ${coupon.code}` : 'New offer'}
      maxWidth="md"
      actions={
        <>
          <AppButton onClick={onClose}>Cancel</AppButton>
          <AppButton variant="contained" loading={save.isPending} onClick={onSubmit}>
            {coupon ? 'Save offer' : 'Create offer'}
          </AppButton>
        </>
      }
    >
      <Stack component="form" noValidate onSubmit={onSubmit} spacing={2.5}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormTextField
              control={control}
              name="code"
              label="Code"
              required
              helperText="What users type at checkout, e.g. WELCOME20"
              slotProps={{ htmlInput: { autoCapitalize: 'characters', spellCheck: false } }}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <FormSelect
              control={control}
              name="discountType"
              label="Discount"
              options={[
                { value: 'percent', label: 'Percent off' },
                { value: 'flat', label: 'Amount off' },
              ]}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <FormTextField
              control={control}
              name="value"
              label={discountType === 'percent' ? 'Percent' : 'Amount'}
              slotProps={{
                input:
                  discountType === 'percent'
                    ? { endAdornment: <InputAdornment position="end">%</InputAdornment> }
                    : { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
                htmlInput: { inputMode: 'decimal' },
              }}
            />
          </Grid>
          <Grid size={12}>
            <FormTextField
              control={control}
              name="description"
              label="Description"
              required
              helperText="Shown to users with the offer, and in this list."
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormTextField
              control={control}
              name="startsOn"
              label="Starts on"
              type="date"
              slotProps={{ inputLabel: { shrink: true } }}
              helperText="Empty = now"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormTextField
              control={control}
              name="endsOn"
              label="Last day"
              type="date"
              slotProps={{ inputLabel: { shrink: true } }}
              helperText="Empty = no end"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormTextField
              control={control}
              name="maxRedemptions"
              label="Total uses allowed"
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              helperText="Empty = unlimited. 1 use per person."
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <MultiSelectList
              label="Products"
              options={products.map((p) => ({
                value: p.id,
                label: p.name,
                hint: p.isActive ? undefined : 'not on sale',
              }))}
              value={productIds.value}
              onChange={productIds.onChange}
              helperText="None selected = every product."
              searchAbove={0}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <MultiSelectList
              label="Only for these users"
              options={accounts
                .filter((a) => !a.adminRole)
                .map((a) => ({ value: a.id, label: a.name, hint: a.email }))}
              value={userIds.value}
              onChange={userIds.onChange}
              helperText="None selected = everyone. Others get “This code is not valid.”"
              searchAbove={5}
            />
          </Grid>
        </Grid>
        <FormSwitch
          control={control}
          name="showAtCheckout"
          label="Show under “Offers for you” at checkout"
          helperText="When off, the code works only if the user types it."
        />
        <FormSwitch control={control} name="isActive" label="Active" />
      </Stack>
    </AppDialog>
  )
}
