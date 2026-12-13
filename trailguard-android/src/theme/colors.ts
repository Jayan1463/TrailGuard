/**
 * TRAILGUARD Android: Formal GIS Design System Color Palette
 *
 * Blue map controls, neutral surfaces, and clear status colors.
 */

export const colors = {
  // Legacy names retained for existing call sites.
  forest950: '#354B68',
  forest900: '#354B68',
  forest800: '#4F6684',
  forest700: '#4F6684',
  forest600: '#4F6684',
  forest500: '#73859C',
  forest200: '#DCE4ED',
  forest100: '#ECEFF3',
  forest50: '#F7F8FA',

  emerald600: '#4F6684',
  emerald500: '#647D9D',
  emerald400: '#8096B1',
  emerald300: '#A7B8CD',
  emerald200: '#CBD7E6',
  emerald100: '#E2E8F0',
  emerald50: '#F0F3F7',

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
  infoBlue: '#4F6684',
  infoBlueLight: '#ECEFF3',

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
  screenBg: '#F4F5F7',
  border: '#DADCE0',
  borderDark: '#BDC1C6',
  textPrimary: '#263240',
  textSecondary: '#5F6368',
  textMuted: '#80868B',
  textLight: '#9A9A9A',

  // Semantic Design System Aliases
  primary: '#4F6684',
  primaryDark: '#354B68',
  primaryLight: '#B8C8DF',
  secondary: '#5F6368',
  surface: '#ffffff',
  surfaceSubtle: '#F4F5F7',
  background: '#F4F5F7',

  text: {
    primary: '#263240',
    secondary: '#5F6368',
    muted: '#80868B',
    inverse: '#ffffff',
  },

  pin: {
    start: '#4F6684',
    destination: '#DA6E3C',
    intermediate: '#777777',
  },

  trail: {
    open: '#222222',
    closed: '#555555',
    restricted: '#777777',
    routeActive: '#4F6684',
  },
};

export default colors;
