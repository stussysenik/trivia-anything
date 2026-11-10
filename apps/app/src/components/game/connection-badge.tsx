import { Pressable, View } from 'react-native';

import { SignalBars, Text, spacing, useTheme } from '@trivia/ui';
import { connectionLabel, connectionLevel } from '@trivia/game';

import { useRoom } from '@/lib/room';

export function ConnectionBadge() {
  const { colors } = useTheme();
  const { connection, reconnect } = useRoom();
  const level = connectionLevel(connection);
  const label = connectionLabel(connection);
  const canRetry = level < 2;

  return (
    <Pressable
      onPress={canRetry ? reconnect : undefined}
      accessibilityRole={canRetry ? 'button' : 'text'}
      accessibilityLabel={canRetry ? `${label}. Reconnect` : `Connection: ${label}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 }}
    >
      <SignalBars level={level} />
      <Text
        variant="mono"
        tone={level >= 3 ? 'muted' : level === 2 ? 'warning' : 'negative'}
        style={{ fontSize: 10 }}
      >
        {label}
      </Text>
      {canRetry ? (
        <View style={{ paddingLeft: 2 }}>
          <Text variant="small" tone="primary">
            Reconnect
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
