import { Link } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { Avatar, Card, Text, spacing, useTheme } from '@trivia/ui';
import {
  formatMs as formatMsFromGame,
  formatNumber as formatNumberFromGame,
  type LeaderboardRow,
} from '@trivia/game';

/** Leaderboard table that survives 360px: numerical columns fold away first. */
export function LeaderboardTable({
  rows,
  loading = false,
  highlightId,
  emptyLabel = 'No rounds scored yet. Play one and take the top spot.',
}: {
  rows: LeaderboardRow[];
  loading?: boolean;
  highlightId?: string | null;
  emptyLabel?: string;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const compact = width < 720;

  const head = (label: string, style: StyleProp<TextStyle>) => (
    <Text variant="micro" tone="muted" style={style}>
      {label}
    </Text>
  );

  return (
    <Card pad={0} style={{ overflow: 'hidden' }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: compact ? spacing[4] : spacing[5],
          paddingVertical: spacing[3],
          backgroundColor: colors.sunken,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        {head('#', { width: 30 })}
        {head('Player', { flex: 1 })}
        {head('Points', { width: compact ? 78 : 100, textAlign: 'right' })}
        {!compact ? head('Rounds', { width: 72, textAlign: 'right' }) : null}
        {!compact ? head('Average', { width: 80, textAlign: 'right' }) : null}
        {head('Fastest', { width: 74, textAlign: 'right' })}
      </View>

      {loading ? (
        <View style={{ paddingVertical: spacing[9], alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : rows.length === 0 ? (
        <View style={{ paddingVertical: spacing[8], paddingHorizontal: spacing[5] }}>
          <Text variant="body" tone="muted">
            {emptyLabel}
          </Text>
        </View>
      ) : (
        rows.map((row, index) => (
          <View
            key={row.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: compact ? spacing[4] : spacing[5],
              paddingVertical: 12,
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: colors.border,
              backgroundColor: highlightId === row.id ? colors.highlight : 'transparent',
            }}
          >
            <Text
              variant="mono"
              tone={row.rank <= 3 ? 'primary' : 'muted'}
              style={{ width: 30, fontWeight: row.rank <= 3 ? '600' : '400' }}
            >
              {row.rank}
            </Text>

            <Link href={`/players/${encodeURIComponent(row.name)}` as never} asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${row.name}, rank ${row.rank}`}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing[2] + 2 }}
              >
                <Avatar name={row.name} size={compact ? 24 : 28} />
                <Text variant="bodyStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {row.name}
                </Text>
              </Pressable>
            </Link>

            <Text
              style={{
                width: compact ? 78 : 100,
                textAlign: 'right',
                fontVariant: ['tabular-nums'],
                color: colors.text,
              }}
            >
              {formatNumberFromGame(row.points)}
            </Text>
            {!compact ? (
              <Text
                variant="small"
                tone="muted"
                style={{ width: 72, textAlign: 'right', fontVariant: ['tabular-nums'] }}
              >
                {formatNumberFromGame(row.rounds)}
              </Text>
            ) : null}
            {!compact ? (
              <Text
                variant="small"
                tone="muted"
                style={{ width: 80, textAlign: 'right', fontVariant: ['tabular-nums'] }}
              >
                {formatNumberFromGame(row.average)}
              </Text>
            ) : null}
            <Text
              variant="small"
              tone="muted"
              style={{ width: 74, textAlign: 'right', fontVariant: ['tabular-nums'] }}
            >
              {formatMsFromGame(row.fastestMs)}
            </Text>
          </View>
        ))
      )}
    </Card>
  );
}
