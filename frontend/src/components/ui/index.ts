/**
 * The UI kit: the only entry point to MUI for features (lint-enforced).
 * See FRONTEND_RULES.md §5. Icons may be imported directly from '@mui/icons-material'.
 */
export * from './primitives'
export * from './AppButton'
export { AppIconButton, type AppIconButtonProps } from './AppIconButton'
export { AppHeading, AppText, type AppHeadingProps, type AppTextProps } from './AppText'
export { AppLink, type AppLinkProps } from './AppLink'
export { AppRating, type AppRatingProps } from './AppRating'
export { AppChoiceChips, type AppChoiceChipsProps, type AppChoiceOption } from './AppChoiceChips'
export {
  AppCheckbox,
  AppSearchField,
  AppSelect,
  AppSwitch,
  AppTextField,
  type AppCheckboxProps,
  type AppSearchFieldProps,
  type AppSelectOption,
  type AppSelectProps,
  type AppSwitchProps,
  type AppTextFieldProps,
} from './AppInputs'
export { AppPasswordField, type AppPasswordFieldProps } from './AppPasswordField'
export {
  AppAccordion,
  AppCard,
  AppPaper,
  AppTabs,
  type AppAccordionProps,
  type AppCardProps,
  type AppPaperProps,
  type AppTab,
  type AppTabsProps,
} from './AppSurfaces'
export {
  AppDialog,
  AppDrawer,
  AppMenu,
  AppTooltip,
  type AppDialogProps,
  type AppDrawerProps,
  type AppMenuProps,
  type AppTooltipProps,
} from './AppOverlays'
export {
  AppAvatar,
  AppBadge,
  AppChip,
  type AppAvatarProps,
  type AppBadgeProps,
  type AppChipProps,
} from './AppDataDisplay'
export {
  AppAlert,
  AppCircularProgress,
  AppLinearProgress,
  AppSkeleton,
  type AppAlertProps,
  type AppCircularProgressProps,
  type AppLinearProgressProps,
  type AppSkeletonProps,
} from './AppFeedback'
export { notify } from './notify'
