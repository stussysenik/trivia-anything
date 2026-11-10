import { Platform, type TextStyle, type ViewStyle } from 'react-native';

import { typeScale } from './palette';

export * from './palette';
export { colors, spacing, radii, layout, breakpoints, tracking, typeScale, motion } from './palette';
export type { Palette, ColorScheme, TypeStyle } from './palette';

/**
 * One typeface pairing across platforms: Inter on the web (loaded in +html.tsx),
 * the platform UI face on device. Mono is used for stats and labels only.
 */
export const fonts = {
  sans: Platform.select({
    web: 'Inter, "Inter var", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }) as string,
  mono: Platform.select({
    web: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }) as string,
};

/** Elevation is reserved for floating surfaces, never for cards. */
export const shadows = {
  floating: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0 18px 50px rgba(17, 20, 17, 0.13), 0 1px 2px rgba(17, 20, 17, 0.06)',
    } as ViewStyle,
    default: {
      shadowColor: '#101310',
      shadowOpacity: 0.16,
      shadowRadius: 22,
      shadowOffset: { width: 0, height: 10 },
      elevation: 8,
    },
  }) as ViewStyle,
};

export const type = {
  display: { ...typeScale.display, fontFamily: fonts.sans },
  title: { ...typeScale.title, fontFamily: fonts.sans },
  h1: { ...typeScale.h1, fontFamily: fonts.sans },
  h2: { ...typeScale.h2, fontFamily: fonts.sans },
  h3: { ...typeScale.h3, fontFamily: fonts.sans },
  body: { ...typeScale.body, fontFamily: fonts.sans },
  bodyStrong: { ...typeScale.bodyStrong, fontFamily: fonts.sans },
  small: { ...typeScale.small, fontFamily: fonts.sans },
  micro: {
    ...typeScale.micro,
    fontFamily: fonts.sans,
    textTransform: 'uppercase' as const,
  },
  mono: { ...typeScale.mono, fontFamily: fonts.mono },
  stat: {
    ...typeScale.stat,
    fontFamily: fonts.sans,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
  statLarge: {
    ...typeScale.statLarge,
    fontFamily: fonts.sans,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
  quote: { ...typeScale.quote, fontFamily: fonts.sans },
};

/** Web-only enhancement, kept here so no screen has to know about DOM. */
export const webOnly = {
  cursor: Platform.OS === 'web' ? ({ cursor: 'pointer' } as unknown as ViewStyle) : null,
} as const;
