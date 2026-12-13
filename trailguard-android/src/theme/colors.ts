/**
 * TRAILGUARD Android: Formal GIS Design System Color Palette
 *
 * Blue map controls, neutral surfaces, and clear status colors.
 */

export const colors = {
  // Legacy names retained for existing call sites.
  forest950: '#103126',
  forest900: '#103126',
  forest800: '#245A41',
  forest700: '#173B30',
  forest600: '#173B30',
  forest500: '#4F8060',
  forest200: '#D5E4D6',
  forest100: '#F0F3EC',
  forest50: '#F8FAF5',

  emerald600: '#188038',
  emerald500: '#34A853',
  emerald400: '#5BB974',
  emerald300: '#81C995',
  emerald200: '#A8DAB5',
  emerald100: '#CEEAD6',
  emerald50: '#E6F4EA',

  // Secondary Navy / Slate
  navy950: '#111111',
  navy900: '#171717',
  navy800: '#292929',
  navy700: '#404040',
  navy600: '#5A5A5A',
  navy500: '#6B6B6B',
  navy400: '#9A9A9A',
  navy300: '#D0D0D0',
  navy200: '#E2E2E2',
  navy100: '#F0F0F0',
  navy50: '#F7F7F7',

  // Status & Alert Colors
  dangerRed: '#D93025',
  dangerRedLight: '#FCE8E6',
  warningAmber: '#B06000',
  warningAmberLight: '#FEF7E0',
  infoBlue: '#173B30',
  infoBlueLight: '#F0F3EC',

  // Extended Amber / Crimson
  amber50: '#F6F6F6',
  amber100: '#E5E5E5',
  amber200: '#CFCFCF',
  amber400: '#777777',
  amber500: '#666666',
  amber700: '#444444',
  amber800: '#333333',
  amber900: '#222222',

  crimson50: '#F5F5F5',
  crimson100: '#E9E9E9',
  crimson500: '#555555',
  crimson600: '#444444',
  crimson700: '#333333',

  // UI Neutrals
  white: '#ffffff',
  black: '#000000',
  cardBg: '#ffffff',
  screenBg: '#FBF8F2',
  border: '#DADCE0',
  borderDark: '#BDC1C6',
  textPrimary: '#1D2A23',
  textSecondary: '#5F6368',
  textMuted: '#80868B',
  textLight: '#9A9A9A',

  // Semantic Design System Aliases
  primary: '#173B30',
  primaryDark: '#103126',
  primaryLight: '#A8D2B7',
  secondary: '#5F6368',
  surface: '#ffffff',
  surfaceSubtle: '#FBF8F2',
  background: '#FBF8F2',

  text: {
    primary: '#1D2A23',
    secondary: '#5F6368',
    muted: '#80868B',
    inverse: '#ffffff',
  },

  pin: {
    start: '#173B30',
    destination: '#DA6E3C',
    intermediate: '#777777',
  },

  trail: {
    open: '#222222',
    closed: '#555555',
    restricted: '#777777',
    routeActive: '#173B30',
  },
};

export default colors;
