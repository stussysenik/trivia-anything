import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform, useColorScheme } from 'react-native';

import { colors, type ColorScheme, type Palette } from './palette';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export interface ThemeValue {
  mode: ThemeMode;
  scheme: ColorScheme;
  colors: Palette;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);
const STORAGE_KEY = 'trivia.theme';

export function ThemeProvider({
  children,
  storage,
  initialMode = 'system',
}: {
  children: ReactNode;
  storage?: ThemeStorage;
  initialMode?: ThemeMode;
}) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const hydrated = useRef(false);

  useEffect(() => {
    if (!storage) {
      hydrated.current = true;
      return;
    }
    let cancelled = false;
    storage
      .getItem(STORAGE_KEY)
      .then((stored) => {
        if (!cancelled && (stored === 'light' || stored === 'dark' || stored === 'system')) {
          setModeState(stored);
        }
      })
      .finally(() => {
        hydrated.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, [storage]);

  const scheme: ColorScheme = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.theme = scheme;
    root.style.colorScheme = scheme;
  }, [scheme]);

  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next);
      if (storage) void storage.setItem(STORAGE_KEY, next);
    },
    [storage],
  );

  const toggle = useCallback(() => {
    const next: ThemeMode = scheme === 'dark' ? 'light' : 'dark';
    setModeState(next);
    if (storage) void storage.setItem(STORAGE_KEY, next);
  }, [scheme, storage]);

  const value = useMemo<ThemeValue>(
    () => ({ mode, scheme, colors: colors[scheme], setMode, toggle }),
    [mode, scheme, setMode, toggle],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
  return value;
}

/** Convenience hook for responsive layout decisions (no CSS media queries in RN). */
export function useBreakpoint(width: number) {
  return useMemo(
    () => ({
      isSmall: width < 480,
      isMobile: width < 768,
      isTablet: width >= 768 && width < 1024,
      isDesktop: width >= 1024,
      isWide: width >= 1280,
    }),
    [width],
  );
}
