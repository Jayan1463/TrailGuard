/** TrailGuard map interface design tokens. */
export const expedition = {
  dark: {
    background: '#151B24', surface: '#1E2733', raised: '#293545',
    accent: '#B8C8DF', text: '#EFF2F7', muted: '#B1BECE',
    warning: '#F0A172', danger: '#F28B82', border: '#46566C',
    onAccent: '#1C293A',
  },
  light: {
    background: '#F4F5F7', surface: '#FFFFFF', raised: '#ECEFF3',
    accent: '#4F6684', text: '#263240', muted: '#596574',
    warning: '#DA6E3C', danger: '#C94B3B', border: '#D8DFE8',
    onAccent: '#FFFFFF',
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 8, md: 10, lg: 14, sheet: 18 },
  type: { caption: 12, body: 15, subtitle: 18, title: 24, display: 28 },
  target: 44,
} as const;

export type ExpeditionPalette = typeof expedition.dark | typeof expedition.light;
