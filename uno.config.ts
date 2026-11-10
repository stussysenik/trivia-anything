import { defineConfig, presetWind3 } from 'unocss';

import { colors, layout, motion, radii, spacing } from './packages/ui/src/palette';

/**
 * UnoCSS owns the **web shell** only: CSS custom properties from the design
 * tokens, the focus ring, selection, scrollbars, the paper grain and the
 * reduced-motion rules that React Native styles cannot express.
 *
 * React Native components stay token-driven (StyleSheet), so the same design
 * system renders identically on iOS and Android where CSS does not exist.
 * The output is committed at apps/app/public/uno.css and linked from +html.tsx.
 *
 *   bun run uno:build
 */

const light = colors.light;
const dark = colors.dark;

const vars = (palette: typeof light) => `
  --tr-bg: ${palette.bg};
  --tr-surface: ${palette.surface};
  --tr-sunken: ${palette.sunken};
  --tr-text: ${palette.text};
  --tr-muted: ${palette.muted};
  --tr-border: ${palette.border};
  --tr-primary: ${palette.primary};
  --tr-primary-strong: ${palette.primaryStrong};
  --tr-on-primary: ${palette.onPrimary};
  --tr-highlight: ${palette.highlight};
  --tr-positive: ${palette.positive};
  --tr-negative: ${palette.negative};
  --tr-warning: ${palette.warning};
  --tr-gutter: ${layout.gutter}px;
  --tr-content: ${layout.content}px;
`;

export default defineConfig({
  presets: [presetWind3({ preflight: false })],
  content: {
    filesystem: ['apps/app/src/**/*.{ts,tsx}', 'apps/app/*.html'],
  },
  theme: {
    colors: {
      paper: light.bg,
      surface: light.surface,
      ink: light.text,
      muted: light.muted,
      line: light.border,
      accent: light.primary,
    },
    spacing: Object.fromEntries(Object.entries(spacing).map(([key, value]) => [key, `${value}px`])),
    borderRadius: Object.fromEntries(Object.entries(radii).map(([key, value]) => [key, `${value}px`])),
    transitionDuration: {
      fast: `${motion.fast}ms`,
      base: `${motion.base}ms`,
      slow: `${motion.slow}ms`,
    },
  },
  shortcuts: {
    'tr-container': 'mx-auto w-full max-w-[1120px] px-5 md:px-6',
    'tr-hairline': 'border-t border-[var(--tr-border)]',
    'tr-focus': 'focus-visible:outline-none',
  },
  rules: [
    ['tr-tabular', { 'font-variant-numeric': 'tabular-nums' }],
    [
      'tr-skip-link',
      {
        position: 'absolute',
        left: '12px',
        top: '-48px',
        'z-index': '100',
        padding: '10px 16px',
        background: 'var(--tr-primary)',
        color: 'var(--tr-on-primary)',
        'border-radius': '10px',
        transition: 'top 140ms ease',
      },
    ],
  ],
  preflights: [
    {
      getCSS: () => `
:root { ${vars(light)} color-scheme: light; }
:root[data-theme="dark"] { ${vars(dark)} color-scheme: dark; }

html {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
  background: var(--tr-bg);
  scroll-behavior: smooth;
}

body {
  margin: 0;
  min-height: 100dvh;
  background: var(--tr-bg);
  color: var(--tr-text);
  font-feature-settings: "kern" 1, "liga" 1, "calt" 1;
  overscroll-behavior-y: none;
}

/* A barely-there paper grain: negative space should feel like paper, not plastic. */
body::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0.5;
  background-image: radial-gradient(rgba(27, 29, 27, 0.032) 0.6px, transparent 0.6px);
  background-size: 3px 3px;
}
:root[data-theme="dark"] body::before {
  opacity: 0.35;
  background-image: radial-gradient(rgba(255, 255, 255, 0.028) 0.6px, transparent 0.6px);
}

::selection { background: var(--tr-primary); color: var(--tr-on-primary); }

a { color: inherit; text-decoration: none; }

/* React Native Web inputs do not get a platform focus ring; give the web one. */
:focus-visible {
  outline: 2px solid var(--tr-primary);
  outline-offset: 2px;
}
input:focus-visible, textarea:focus-visible, [role="button"]:focus-visible {
  outline-offset: 3px;
}

::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb {
  background: var(--tr-border);
  border-radius: 999px;
  border: 3px solid var(--tr-bg);
}
::-webkit-scrollbar-thumb:hover { background: var(--tr-muted); }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

@media print {
  body::before { display: none; }
  [data-print-hidden] { display: none !important; }
  body { background: white; color: black; }
}
`,
    },
  ],
});
