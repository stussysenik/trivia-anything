import { Pressable } from 'react-native';

import { Icon, radii, useTheme } from '@trivia/ui';

export function ThemeToggle() {
  const { colors, scheme, toggle } = useTheme();
  const next = scheme === 'dark' ? 'light' : 'dark';
  return (
    <Pressable
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${next} theme`}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.md,
        backgroundColor: pressed ? colors.sunken : 'transparent',
      })}
    >
      <Icon name={scheme === 'dark' ? 'sun' : 'moon'} size={17} color={colors.muted} />
    </Pressable>
  );
}
