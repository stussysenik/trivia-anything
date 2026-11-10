import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * A small, consistent icon set — 1.6px strokes, 24px grid, currentColor.
 * Keeping them local avoids an icon library whose visual language we cannot control.
 */

export type IconName =
  | 'play'
  | 'arrow-right'
  | 'arrow-up-right'
  | 'sun'
  | 'moon'
  | 'menu'
  | 'close'
  | 'flame'
  | 'send'
  | 'check'
  | 'chevron-right'
  | 'chevron-down'
  | 'trophy'
  | 'users'
  | 'clock'
  | 'signal'
  | 'crown'
  | 'spark'
  | 'external';

const paths: Record<IconName, ReactNode> = {
  play: <Path d="M7 4.5 20 12 7 19.5Z" fill="currentColor" stroke="none" />,
  'arrow-right': (
    <>
      <Path d="M4 12h15" />
      <Path d="m13 6 6 6-6 6" />
    </>
  ),
  'arrow-up-right': (
    <>
      <Path d="M7 17 17 7" />
      <Path d="M8 7h9v9" />
    </>
  ),
  sun: (
    <>
      <Circle cx="12" cy="12" r="4" />
      <Path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <Path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a7 7 0 0 0 9.7 9.7Z" />,
  menu: <Path d="M4 7h16M4 12h16M4 17h16" />,
  close: <Path d="M6 6l12 12M18 6 6 18" />,
  flame: (
    <Path d="M12 2.7s5.6 4.6 5.6 9.4a5.6 5.6 0 1 1-11.2 0c0-1.7.8-3.2 1.7-4.4.5 1.4 1.3 2.3 2.4 2.8-.3-3.1.6-5.8 1.5-7.8Z" />
  ),
  send: (
    <>
      <Path d="M21.5 2.5 11 13" />
      <Path d="M21.5 2.5 15 21l-4-8-8-4Z" />
    </>
  ),
  check: <Path d="m4.5 12.5 5 5 10-11" />,
  'chevron-right': <Path d="m9 5 7 7-7 7" />,
  'chevron-down': <Path d="m5 9 7 7 7-7" />,
  trophy: (
    <>
      <Path d="M8 4h8v5a4 4 0 0 1-8 0Z" />
      <Path d="M8 5H5a3 3 0 0 0 3 5M16 5h3a3 3 0 0 1-3 5" />
      <Path d="M12 13v4M8.5 21h7M10 17h4" />
    </>
  ),
  users: (
    <>
      <Circle cx="9" cy="8" r="3.2" />
      <Path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
      <Path d="M16 5.2a3 3 0 0 1 0 5.8M17 14.8c2.4.5 4 2.3 4 5.2" />
    </>
  ),
  clock: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 7.5V12l3 1.8" />
    </>
  ),
  signal: <Path d="M4 20v-4M9.3 20V11M14.7 20V7M20 20V3" strokeLinecap="round" />,
  crown: (
    <>
      <Path d="M3.5 8.5 7 12l5-6.5 5 6.5 3.5-3.5-1.8 9.5H5.3Z" />
      <Path d="M6 21h12" />
    </>
  ),
  spark: <Path d="M12 3v5M12 16v5M3 12h5M16 12h5M6.3 6.3l3 3M14.7 14.7l3 3M17.7 6.3l-3 3M9.3 14.7l-3 3" />,
  external: (
    <>
      <Path d="M14 4h6v6" />
      <Path d="M20 4 11 13" />
      <Path d="M18 14v5.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-13a.5.5 0 0 1 .5-.5H10" />
    </>
  ),
};

export function Icon({
  name,
  size = 18,
  color = 'currentColor',
  strokeWidth = 1.6,
  accessibilityLabel,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  accessibilityLabel?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityLabel={accessibilityLabel}
    >
      {paths[name]}
    </Svg>
  );
}

/** The brand mark: a crown in a teal tile. Small enough to read at 20px. */
export function Mark({
  size = 26,
  tone = 'primary',
  background,
}: {
  size?: number;
  tone?: string;
  background?: string;
}) {
  const radius = size * 0.28;
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" accessibilityLabel="TriviaRoyale">
      <Rect x="0" y="0" width="26" height="26" rx={radius} fill={background ?? '#0E6E62'} />
      <Path
        d="M6.4 9.3 9.4 12l3.6-4.6L16.6 12l3-2.7-1.5 7.3H7.9Z"
        fill="none"
        stroke={tone}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path d="M8.4 21h9.2" stroke={tone} strokeWidth="1.5" strokeLinecap="round" />
    </Svg>
  );
}
