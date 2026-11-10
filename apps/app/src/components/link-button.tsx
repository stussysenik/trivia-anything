import { Link, type Href } from 'expo-router';
import { Platform, Pressable, Text as RNText, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, motion, radii, spacing, type, useTheme, type IconName } from '@trivia/ui';

/** A link that looks like a button but keeps real anchor semantics on the web. */
export function LinkButton({
  href,
  label,
  variant = 'primary',
  size = 'md',
  iconRight,
  iconLeft,
  fullWidth = false,
  style,
}: {
  href: string;
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  iconRight?: IconName;
  iconLeft?: IconName;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const height = size === 'sm' ? 32 : size === 'lg' ? 48 : 40;
  const padding = size === 'sm' ? spacing[3] : size === 'lg' ? spacing[6] : spacing[5];
  const fontSize = size === 'sm' ? 14 : size === 'lg' ? 16 : 15;
  const foreground = variant === 'primary' ? colors.onPrimary : colors.text;

  return (
    <Link href={href as Href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={label}
        style={({ pressed }) => [
          {
            height,
            minHeight: height,
            paddingHorizontal: padding,
            borderRadius: radii.md,
            borderWidth: 1,
            borderColor: variant === 'primary' ? 'transparent' : variant === 'ghost' ? 'transparent' : colors.border,
            backgroundColor: variant === 'primary' ? colors.primary : variant === 'secondary' ? colors.surface : 'transparent',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing[2],
            opacity: pressed ? 0.82 : 1,
            alignSelf: fullWidth ? 'stretch' : 'flex-start',
            ...(Platform.OS === 'web'
              ? ({ cursor: 'pointer', transitionDuration: `${motion.fast}ms` } as unknown as ViewStyle)
              : {}),
          },
          fullWidth ? { width: '100%' } : null,
          style,
        ]}
      >
        {iconLeft ? <Icon name={iconLeft} size={size === 'sm' ? 15 : 17} color={foreground} /> : null}
        <RNText style={{ ...type.bodyStrong, fontSize, color: foreground }} numberOfLines={1}>
          {label}
        </RNText>
        {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 15 : 17} color={foreground} /> : null}
      </Pressable>
    </Link>
  );
}
