import { View } from 'react-native';

import {
  Eyebrow,
  Icon,
  Row,
  Text,
  spacing,
  useTheme,
} from '@trivia/ui';
import { streakHeat } from '@trivia/game';

import { useRoom } from '@/lib/room';
import { useSession } from '@/lib/session';
import { ConnectionBadge } from './connection-badge';

export function GameBar() {
  const { colors } = useTheme();
  const { snapshot } = useRoom();
  const { signedIn } = useSession();
  const me = snapshot?.me;
  const streak = me?.streak ?? 0;
  const heat = streakHeat(streak);
  const flame = heat >= 4 ? colors.flame : heat >= 2 ? colors.warning : colors.muted;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.surface,
        minHeight: 48,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], flexShrink: 1 }}>
        <Eyebrow>Trivia</Eyebrow>
        <Text variant="small" tone="muted" numberOfLines={1}>
          {snapshot ? `Round ${snapshot.round.number || '—'}` : 'Joining…'}
        </Text>
      </View>

      {signedIn && streak > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingHorizontal: spacing[2] + 2,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: colors.highlight,
          }}
        >
          <Icon name="flame" size={13} color={flame} />
          <Text variant="small" style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>
            {streak}
          </Text>
          <Text variant="small" tone="muted">
            in a row
          </Text>
        </View>
      ) : null}

      <View style={{ flex: 1 }} />
      <ConnectionBadge />
    </View>
  );
}
