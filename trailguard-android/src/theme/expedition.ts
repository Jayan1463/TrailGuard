/** TrailGuard map interface design tokens. */
export const expedition = {
  dark: {
    background: '#14221C', surface: '#203128', raised: '#2B4034',
    accent: '#A8D2B7', text: '#F6F4EA', muted: '#B3C0B3',
    warning: '#F0A172', danger: '#F28B82', border: '#405446',
    onAccent: '#14221C',
  },
  light: {
    background: '#FBF8F2', surface: '#FFFFFF', raised: '#F0F3EC',
    accent: '#173B30', text: '#1D2A23', muted: '#728075',
    warning: '#DA6E3C', danger: '#C94B3B', border: '#E4E7DF',
    onAccent: '#FFFFFF',
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 8, md: 12, lg: 16, sheet: 20 },
  type: { caption: 12, body: 15, subtitle: 18, title: 24, display: 30 },
  target: 44,
} as const;

export type ExpeditionPalette = typeof expedition.dark | typeof expedition.light;
