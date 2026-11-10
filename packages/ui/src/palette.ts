/**
 * Pure token values — no React, no react-native imports. This file is read by
 * the app, the design system and the UnoCSS config (which runs in Node).
 *
 * Palette: Scandinavian editorial. Warm paper in light, deep green-black in dark,
 * one saturated accent (teal), semantic colour only for state.
 */

export type ColorScheme = 'light' | 'dark';

export const colors = {
  light: {
    bg: '#F5F4EF',
    surface: '#FCFBF7',
    sunken: '#ECEAE2',
    text: '#1B1D1B',
    muted: '#666C64',
    border: '#DCD9CF',
    borderStrong: '#C6C2B6',
    primary: '#0E6E62',
    primaryStrong: '#085A50',
    onPrimary: '#FCFBF7',
    highlight: '#E3EDE7',
    positive: '#2C664B',
    negative: '#9C3A2B',
    warning: '#9A7028',
    onNegative: '#FCFBF7',
    onWarning: '#FCFBF7',
    overlay: 'rgba(20, 22, 20, 0.44)',
    flame: '#B4662E',
  },
  dark: {
    bg: '#111412',
    surface: '#181C19',
    sunken: '#0C0F0D',
    text: '#E9E8E1',
    muted: '#9AA199',
    border: '#2A302C',
    borderStrong: '#3C4440',
    primary: '#79C6B4',
    primaryStrong: '#9ADACA',
    onPrimary: '#0A1714',
    highlight: '#1B2A24',
    positive: '#7CC49B',
    negative: '#E08A75',
    warning: '#D9B06B',
    onNegative: '#1A0F0C',
    onWarning: '#1A1409',
    overlay: 'rgba(0, 0, 0, 0.62)',
    flame: '#D99055',
  },
} as const;

/** Same keys as the light palette, widened to plain strings for both themes. */
export type Palette = { [K in keyof (typeof colors)['light']]: string };

/** 4px base. Names are indices, not pixel values, so rhythm stays consistent. */
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 32,
  8: 40,
  9: 48,
  10: 64,
  11: 80,
  12: 96,
  13: 128,
} as const;

export const radii = {
  none: 0,
  xs: 3,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  pill: 999,
} as const;

export const layout = {
  content: 1120,
  narrow: 760,
  reading: 700,
  gutter: 24,
  gutterSmall: 20,
  headerHeight: 60,
} as const;

export const breakpoints = {
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1280,
} as const;

/** Letter-spacing values, in px (React Native's unit). */
export const tracking = {
  tightest: -2.4,
  tight: -1.2,
  snug: -0.4,
  normal: 0,
  wide: 0.6,
  wider: 1.4,
} as const;

export interface TypeStyle {
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  fontWeight: '400' | '500' | '600' | '700';
}

export const typeScale = {
  display: { fontSize: 64, lineHeight: 66, letterSpacing: tracking.tightest, fontWeight: '600' },
  title: { fontSize: 46, lineHeight: 50, letterSpacing: tracking.tight, fontWeight: '600' },
  h1: { fontSize: 34, lineHeight: 40, letterSpacing: tracking.tight, fontWeight: '600' },
  h2: { fontSize: 26, lineHeight: 32, letterSpacing: tracking.snug, fontWeight: '600' },
  h3: { fontSize: 19, lineHeight: 26, letterSpacing: tracking.snug, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 26, letterSpacing: tracking.normal, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 26, letterSpacing: tracking.normal, fontWeight: '500' },
  small: { fontSize: 14, lineHeight: 22, letterSpacing: tracking.normal, fontWeight: '400' },
  micro: { fontSize: 11, lineHeight: 14, letterSpacing: tracking.wider, fontWeight: '600' },
  mono: { fontSize: 12, lineHeight: 18, letterSpacing: tracking.wide, fontWeight: '400' },
  stat: { fontSize: 28, lineHeight: 32, letterSpacing: tracking.tight, fontWeight: '600' },
  statLarge: { fontSize: 40, lineHeight: 44, letterSpacing: tracking.tight, fontWeight: '600' },
  quote: { fontSize: 22, lineHeight: 34, letterSpacing: tracking.snug, fontWeight: '400' },
} as const satisfies Record<string, TypeStyle>;

export const motion = {
  fast: 140,
  base: 200,
  slow: 320,
} as const;
