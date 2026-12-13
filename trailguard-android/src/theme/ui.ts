/** Shared interface metrics. Native system typefaces follow each platform's text settings. */
export const ui = {
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { control: 10, panel: 16, sheet: 20 },
  type: { caption: 12, body: 15, label: 14, heading: 20, title: 24 },
  control: { target: 44, primary: 48, tabBar: 64, tabGap: 8, panelGap: 12 },
  motion: { fast: 150, normal: 250 },
  shadow: { shadowColor: '#000000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
} as const;
export const bottomNavigationHeight = (bottomInset: number) => ui.control.tabBar + ui.control.tabGap + bottomInset;
