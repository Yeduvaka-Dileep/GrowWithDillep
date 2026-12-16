import type { Components, Theme } from '@mui/material/styles'

import { radius } from './tokens'

/** Touch screens get 44 px minimum targets (WCAG 2.2 target size). */
const coarsePointer = '@media (pointer: coarse)'

/** Global default props and style overrides for MUI components (customisation level 1). */
export const components: Components<Omit<Theme, 'components'>> = {
  MuiCssBaseline: {
    // The reduced-motion reset is the one accepted use of !important (it must beat component styles).
    styleOverrides: `
      html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
      img, video { max-width: 100%; height: auto; }
      @media (prefers-reduced-motion: reduce) {
        html { scroll-behavior: auto; }
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }
    `,
  },
  MuiButton: {
    defaultProps: { disableElevation: true },
    styleOverrides: {
      root: { borderRadius: radius.base, [coarsePointer]: { minHeight: 44 } },
      sizeLarge: { paddingTop: 10, paddingBottom: 10 },
    },
  },
  MuiIconButton: {
    styleOverrides: { root: { [coarsePointer]: { minWidth: 44, minHeight: 44 } } },
  },
  MuiCard: {
    defaultProps: { elevation: 0 },
    styleOverrides: {
      root: ({ theme }) => ({
        borderRadius: radius.card,
        border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
      }),
    },
  },
  MuiPaper: {
    styleOverrides: { rounded: { borderRadius: radius.card } },
  },
  MuiDialog: {
    styleOverrides: { paperFullScreen: { borderRadius: 0 } },
  },
  MuiAppBar: {
    defaultProps: { elevation: 0, color: 'inherit' },
  },
  MuiTextField: {
    defaultProps: { fullWidth: true },
  },
  MuiChip: {
    styleOverrides: { root: { fontWeight: 500 } },
  },
  MuiLink: {
    defaultProps: { underline: 'hover' },
  },
  MuiTooltip: {
    defaultProps: { arrow: true },
  },
  MuiAccordion: {
    defaultProps: { disableGutters: true, elevation: 0 },
    styleOverrides: {
      root: ({ theme }) => ({
        border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
        '&::before': { display: 'none' },
        '&:not(:last-of-type)': { borderBottom: 0 },
        '&:first-of-type': { borderTopLeftRadius: radius.base, borderTopRightRadius: radius.base },
        '&:last-of-type': {
          borderBottomLeftRadius: radius.base,
          borderBottomRightRadius: radius.base,
        },
      }),
    },
  },
  MuiTab: {
    styleOverrides: { root: { textTransform: 'none', fontWeight: 600, minHeight: 44 } },
  },
  MuiLinearProgress: {
    styleOverrides: { root: { borderRadius: radius.pill } },
  },
}
