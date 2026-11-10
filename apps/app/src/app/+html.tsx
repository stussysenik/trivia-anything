import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * The web shell. Fonts, metadata and the UnoCSS layer live here; the app itself
 * is React Native Web. The inline script applies the saved theme before paint.
 */

const themeBoot = `
(function () {
  try {
    var mode = localStorage.getItem('trivia.theme') || 'system';
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';

    if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
  } catch (e) {}
})();
`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>TriviaRoyale — a trivia game that never ends</title>
        <meta
          name="description"
          content="A free multiplayer trivia game that never ends. Be the first to answer and climb the leaderboard."
        />
        <meta name="theme-color" content="#F5F4EF" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="TriviaRoyale" />
        <meta property="og:title" content="TriviaRoyale" />
        <meta
          property="og:description"
          content="A free multiplayer trivia game that never ends. Be the first to answer and climb the leaderboard."
        />
        <meta name="twitter:card" content="summary_large_image" />

        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="stylesheet" href="/uno.css" />

        <ScrollViewStyleReset />
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="tr-body">
        <a href="#main" className="tr-skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
