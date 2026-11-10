/**
 * TRAILGUARD Android: Formal GIS Design System Color Palette
 *
 * Primary: Dark Forest Green
 * Secondary: Navy Blue / Slate
 * Backgrounds: White and Light Gray
 */

export const colors = {
  // Primary Dark Forest Green
  forest950: '#052e16',
  forest900: '#14532d',
  forest800: '#166534',
  forest700: '#15803d',
  forest600: '#16a34a',
  forest500: '#22c55e',
  forest200: '#bbf7d0',
  forest100: '#dcfce7',
  forest50: '#f0fdf4',

  // Emerald Accent (Active Route Highlight)
  emerald600: '#059669',
  emerald500: '#10b981',
  emerald400: '#34d399',
  emerald300: '#6ee7b7',
  emerald200: '#a7f3d0',
  emerald100: '#d1fae5',
  emerald50: '#ecfdf5',

  // Secondary Navy / Slate
  navy950: '#0b132b',
  navy900: '#0f172a',
  navy800: '#1e293b',
  navy700: '#334155',
  navy600: '#475569',
  navy500: '#64748b',
  navy400: '#94a3b8',
  navy300: '#cbd5e1',
  navy200: '#e2e8f0',
  navy100: '#f1f5f9',
  navy50: '#f8fafc',

  // Status & Alert Colors
  dangerRed: '#dc2626',
  dangerRedLight: '#fee2e2',
  warningAmber: '#d97706',
  warningAmberLight: '#fef3c7',
  infoBlue: '#0284c7',
  infoBlueLight: '#e0f2fe',

  // Extended Amber / Crimson
  amber50: '#fffbeb',
  amber100: '#fef3c7',
  amber200: '#fde68a',
  amber400: '#fbbf24',
  amber500: '#f59e0b',
  amber700: '#b45309',
  amber800: '#92400e',
  amber900: '#78350f',

  crimson50: '#fef2f2',
  crimson100: '#fee2e2',
  crimson500: '#ef4444',
  crimson600: '#dc2626',
  crimson700: '#b91c1c',

  // UI Neutrals
  white: '#ffffff',
  black: '#000000',
  cardBg: '#ffffff',
  screenBg: '#f8fafc',
  border: '#e2e8f0',
  borderDark: '#cbd5e1',
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#64748b',
  textLight: '#94a3b8',

  // Semantic Design System Aliases
  primary: '#14532d',
  primaryDark: '#052e16',
  primaryLight: '#22c55e',
  secondary: '#0f172a',
  surface: '#ffffff',
  surfaceSubtle: '#f8fafc',
  background: '#f1f5f9',

  text: {
    primary: '#0f172a',
    secondary: '#475569',
    muted: '#94a3b8',
    inverse: '#ffffff',
  },

  pin: {
    start: '#15803d', // Green Flag
    destination: '#dc2626', // Red Flag
    intermediate: '#d97706', // Amber Point
  },

  trail: {
    open: '#16a34a',
    closed: '#dc2626',
    restricted: '#d97706',
    routeActive: '#2563eb',
  },
};

export default colors;
