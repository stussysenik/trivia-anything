import { View } from 'react-native';

import { Text, radii, shadows, spacing, useTheme } from '@trivia/ui';

import { useRoom } from '@/lib/room';

/** Global, non-blocking feedback for rate limits and connection errors. */
export function RoomToast() {
  const { error } = useRoom();
  const { colors } = useTheme();
  if (!error) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: spacing[6],
        alignItems: 'center',
        zIndex: 100,
        paddingHorizontal: spacing[4],
      }}
    >
      <View
        style={{
          backgroundColor: colors.text,
          borderRadius: radii.pill,
          paddingHorizontal: spacing[5],
          paddingVertical: spacing[3],
          ...shadows.floating,
        }}
      >
        <Text variant="small" style={{ color: colors.bg }}>
          {error}
        </Text>
      </View>
    </View>
  );
}
