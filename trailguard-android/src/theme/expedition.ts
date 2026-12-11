/** TrailGuard Expedition semantic design tokens. */
export const expedition = {
  dark: {
    background: '#101010', surface: '#1C1C1C', raised: '#292929',
    accent: '#FFFFFF', text: '#F5F5F5', muted: '#BDBDBD',
    warning: '#DDDDDD', danger: '#FFFFFF', border: '#454545',
    onAccent: '#111111',
  },
  light: {
    background: '#F5F5F5', surface: '#FFFFFF', raised: '#EBEBEB',
    accent: '#111111', text: '#171717', muted: '#5D5D5D',
    warning: '#505050', danger: '#111111', border: '#D5D5D5',
    onAccent: '#FFFFFF',
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { sm: 8, md: 12, lg: 16, sheet: 20 },
  type: { caption: 12, body: 15, subtitle: 18, title: 24, display: 30 },
  target: 44,
} as const;

export type ExpeditionPalette = typeof expedition.dark | typeof expedition.light;
