import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  useWindowDimensions,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { Icon, Mark, type IconName } from './icons';
import {
  fonts,
  layout,
  motion,
  radii,
  shadows,
  spacing,
  type,
  type Palette,
} from './tokens';
import { useTheme } from './theme';

/* ------------------------------------------------------------------ layout */

export function Screen({ children, style, ...rest }: ViewProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[{ flex: 1, backgroundColor: colors.bg }, style]}
      {...rest}
    >
      {children}
    </View>
  );
}

export function Container({
  children,
  width = 'content',
  padded = true,
  style,
}: {
  children: React.ReactNode;
  width?: 'content' | 'narrow' | 'reading' | 'full';
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { width: screenWidth } = useWindowDimensions();
  const maxWidth =
    width === 'full' ? undefined : width === 'narrow' ? layout.narrow : width === 'reading' ? layout.reading : layout.content;
  const gutter = screenWidth < 768 ? layout.gutterSmall : layout.gutter;
  return (
    <View
      style={[
        {
          width: '100%',
          maxWidth,
          marginHorizontal: 'auto',
          alignSelf: 'center',
          paddingHorizontal: padded ? gutter : 0,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Stack({
  children,
  gap = 4,
  style,
  ...rest
}: ViewProps & { gap?: keyof typeof spacing }) {
  return (
    <View style={[{ flexDirection: 'column', gap: spacing[gap] }, style]} {...rest}>
      {children}
    </View>
  );
}

export function Row({
  children,
  gap = 3,
  wrap = false,
  align = 'center',
  justify = 'flex-start',
  style,
  ...rest
}: ViewProps & {
  gap?: keyof typeof spacing;
  wrap?: boolean;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
}) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: align,
          justifyContent: justify,
          gap: spacing[gap],
          flexWrap: wrap ? 'wrap' : 'nowrap',
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

export function Rule({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[{ height: 1, backgroundColor: colors.border }, style]} />;
}

/* -------------------------------------------------------------------- type */

type Tone = 'default' | 'muted' | 'primary' | 'primaryStrong' | 'positive' | 'negative' | 'warning' | 'onPrimary' | 'inherit';

const toneKey: Record<Exclude<Tone, 'inherit'>, keyof Palette> = {
  default: 'text',
  muted: 'muted',
  primary: 'primary',
  primaryStrong: 'primaryStrong',
  positive: 'positive',
  negative: 'negative',
  warning: 'warning',
  onPrimary: 'onPrimary',
};

export function Text({
  variant = 'body',
  tone = 'default',
  color,
  align,
  style,
  children,
  ...rest
}: TextProps & {
  variant?: keyof typeof type;
  tone?: Tone;
  color?: string;
  align?: TextStyle['textAlign'];
}) {
  const { colors } = useTheme();
  return (
    <RNText
      style={[
        type[variant],
        {
          color: color ?? (tone === 'inherit' ? undefined : colors[toneKey[tone]]),
          textAlign: align,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </RNText>
  );
}

/** Uppercase micro-label with a hairline — the workhorse of the editorial layout. */
export function Eyebrow({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Text variant="micro" tone="muted" style={style}>
      {children}
    </Text>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <RNText
      style={[
        type.mono,
        {
          color: colors.text,
          borderWidth: 1,
          borderColor: colors.border,
          borderBottomWidth: 2,
          borderRadius: radii.xs,
          backgroundColor: colors.sunken,
          paddingHorizontal: 4,
          paddingVertical: 1,
          overflow: 'hidden',
        },
      ]}
    >
      {children}
    </RNText>
  );
}

/* ------------------------------------------------------------------ button */

export function Button({
  label,
  variant = 'secondary',
  size = 'md',
  onPress,
  disabled = false,
  loading = false,
  fullWidth = false,
  iconLeft,
  iconRight,
  accessibilityLabel,
  style,
}: {
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  iconLeft?: IconName;
  iconRight?: IconName;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  const height = size === 'sm' ? 32 : size === 'lg' ? 48 : 40;
  const padding = size === 'sm' ? spacing[3] : size === 'lg' ? spacing[6] : spacing[5];
  const fontSize = size === 'sm' ? 14 : size === 'lg' ? 16 : 15;
  const isDisabled = disabled || loading;

  const background =
    variant === 'primary'
      ? hovered
        ? colors.primaryStrong
        : colors.primary
      : variant === 'danger'
        ? colors.negative
        : variant === 'secondary'
          ? hovered
            ? colors.sunken
            : colors.surface
          : hovered
            ? colors.sunken
            : 'transparent';

  const foreground =
    variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.onNegative : colors.text;

  const hoverProps: Partial<PressableProps> =
    Platform.OS === 'web'
      ? ({ onHoverIn: () => setHovered(true), onHoverOut: () => setHovered(false) } as Partial<PressableProps>)
      : {};

  const webStyle =
    Platform.OS === 'web'
      ? ({
          cursor: isDisabled ? 'auto' : 'pointer',
          transitionDuration: `${motion.fast}ms`,
        } as unknown as ViewStyle)
      : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      {...hoverProps}
      style={({ pressed }) =>
        [
          {
            height,
            minHeight: height,
            paddingHorizontal: padding,
            borderRadius: radii.md,
            borderWidth: 1,
            borderColor: variant === 'ghost' ? 'transparent' : variant === 'primary' ? 'transparent' : colors.border,
            backgroundColor: background,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing[2],
            opacity: isDisabled ? 0.45 : pressed ? 0.82 : 1,
            alignSelf: fullWidth ? 'stretch' : 'flex-start',
            transform: [{ translateY: pressed && !isDisabled ? 1 : 0 }],
          },
          webStyle,
          fullWidth ? { width: '100%' } : null,
          style,
        ] as StyleProp<ViewStyle>
      }
    >
      {loading ? (
        <ActivityIndicator size="small" color={foreground} />
      ) : (
        <>
          {iconLeft ? <Icon name={iconLeft} size={size === 'sm' ? 15 : 17} color={foreground} /> : null}
          <RNText style={{ ...type.bodyStrong, fontSize, color: foreground }} numberOfLines={1}>
            {label}
          </RNText>
          {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 15 : 17} color={foreground} /> : null}
        </>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------- cards */

export function Card({
  children,
  pad = 6,
  style,
  ...rest
}: ViewProps & { pad?: keyof typeof spacing }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: radii.lg,
          padding: spacing[pad],
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

export function Badge({
  children,
  tone = 'neutral',
  style,
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'primary' | 'positive' | 'warning' | 'negative';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const map = {
    neutral: { bg: colors.sunken, fg: colors.muted },
    primary: { bg: colors.highlight, fg: colors.primaryStrong },
    positive: { bg: `${colors.positive}1F`, fg: colors.positive },
    warning: { bg: `${colors.warning}24`, fg: colors.warning },
    negative: { bg: `${colors.negative}1F`, fg: colors.negative },
  }[tone];
  return (
    <View
      style={[
        {
          backgroundColor: map.bg,
          borderRadius: radii.pill,
          paddingHorizontal: spacing[2] + 2,
          paddingVertical: 3,
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      <RNText style={{ ...type.micro, color: map.fg, letterSpacing: 0.8 }}>{children}</RNText>
    </View>
  );
}

const AVATAR_TONES = ['#DCE7E1', '#E5E2D6', '#E2E4EC', '#EAE0D7'];

export function Avatar({
  name,
  size = 28,
  online,
}: {
  name: string;
  size?: number;
  online?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const initials = useMemo(() => {
    const parts = name.trim().split(/[\s_-]+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return (parts[0] ?? '').slice(0, 2).toUpperCase();
    return `${(parts[0] ?? '')[0] ?? ''}${(parts[1] ?? '')[0] ?? ''}`.toUpperCase();
  }, [name]);
  const toneIndex = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
    return sum % AVATAR_TONES.length;
  }, [name]);
  const dark = scheme === 'dark';
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: dark ? colors.highlight : AVATAR_TONES[toneIndex],
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <RNText
          style={{
            fontFamily: fonts.sans,
            fontSize: size * 0.36,
            fontWeight: '600',
            color: dark ? colors.primaryStrong : colors.primaryStrong,
            letterSpacing: 0.2,
          }}
        >
          {initials}
        </RNText>
      </View>
      {online === undefined ? null : (
        <View
          style={{
            position: 'absolute',
            right: -1,
            bottom: -1,
            width: Math.max(8, size * 0.28),
            height: Math.max(8, size * 0.28),
            borderRadius: 99,
            backgroundColor: online ? colors.positive : colors.borderStrong,
            borderWidth: 2,
            borderColor: colors.surface,
          }}
        />
      )}
    </View>
  );
}

export function Stat({
  label,
  value,
  hint,
  align = 'left',
}: {
  label: string;
  value: string;
  hint?: string;
  align?: 'left' | 'right';
}) {
  return (
    <View style={{ alignItems: align === 'right' ? 'flex-end' : 'flex-start' }}>
      <RNText
        style={[
          type.stat,
          { fontFamily: fonts.sans, fontVariant: ['tabular-nums'] },
        ]}
      >
        {value}
      </RNText>
      <Eyebrow style={{ marginTop: 2 }}>{label}</Eyebrow>
      {hint ? (
        <Text variant="small" tone="muted" style={{ marginTop: 2 }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ inputs */

export function Field({
  label,
  hint,
  error,
  style,
  inputStyle,
  ...rest
}: TextInputProps & {
  label?: string;
  hint?: string;
  error?: string | null;
  inputStyle?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <RNText style={{ ...type.small, color: colors.text, fontWeight: '500' }}>{label}</RNText>
      ) : null}
      <TextInput
        placeholderTextColor={colors.muted}
        {...rest}
        onFocus={(event) => {
          setFocused(true);
          rest.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          rest.onBlur?.(event);
        }}
        style={[
          type.body,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: error ? colors.negative : focused ? colors.primary : colors.border,
            borderRadius: radii.md,
            paddingHorizontal: spacing[4],
            paddingVertical: spacing[3],
            minHeight: 44,
            ...(Platform.OS === 'web'
              ? { outlineStyle: 'none' as unknown as 'solid', transitionDuration: `${motion.fast}ms` }
              : {}),
          },
          inputStyle,
        ]}
      />
      {error ? (
        <RNText style={{ ...type.small, color: colors.negative }}>{error}</RNText>
      ) : hint ? (
        <Text variant="small" tone="muted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------- indicators */

export function LiveDot({ tone = 'positive', size = 7 }: { tone?: 'positive' | 'negative' | 'warning'; size?: number }) {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.35, duration: 1100, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(opacity, { toValue: 1, duration: 1100, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  const color = colors[tone];
  return (
    <Animated.View
      style={{ width: size, height: size, borderRadius: 99, backgroundColor: color, opacity }}
    />
  );
}

export function SignalBars({ level, color }: { level: 0 | 1 | 2 | 3; color?: string }) {
  const { colors } = useTheme();
  const active = color ?? (level === 3 ? colors.positive : level === 2 ? colors.warning : colors.negative);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 12 }}>
      {[0, 1, 2, 3].map((index) => (
        <View
          key={index}
          style={{
            width: 2.5,
            height: 4 + index * 2.4,
            borderRadius: 1,
            backgroundColor: index < Math.max(level, 1) ? active : colors.border,
          }}
        />
      ))}
    </View>
  );
}

export function Wordmark({
  size = 18,
  showMark = true,
  tone,
}: {
  size?: number;
  showMark?: boolean;
  tone?: string;
}) {
  const { colors, scheme } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] + 2 }}>
      {showMark ? (
        <Mark
          size={size * 1.5}
          tone={scheme === 'dark' ? '#0A1714' : '#FCFBF7'}
          background={colors.primary}
        />
      ) : null}
      <RNText
        style={{
          fontFamily: fonts.sans,
          fontSize: size,
          fontWeight: '600',
          letterSpacing: -0.4,
          color: tone ?? colors.text,
        }}
      >
        TriviaRoyale
      </RNText>
    </View>
  );
}

/* ------------------------------------------------------------------- utils */

export const dividerStyle = StyleSheet.create({
  hairline: { height: StyleSheet.hairlineWidth },
});

/** Web-only hook for keyboard shortcuts. No-ops on native. */
export function useWebKey(key: string, handler: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const listener = (event: KeyboardEvent) => {
      if (event.key === key) handler();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [key, handler, enabled]);
}

export type { IconName };
