import { View, useWindowDimensions } from 'react-native';

import { Container, Eyebrow, Text, spacing, useTheme } from '@trivia/ui';
import { formatNumber, type RoomStats } from '@trivia/game';

/** The "this month" strip under the hero: live numbers, no decoration. */
export function StatStrip({ stats }: { stats: RoomStats | null }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const compact = width < 640;

  const items = [
    { label: 'Rounds played', value: stats ? formatNumber(stats.monthly.rounds) : '—', hint: 'this month' },
    { label: 'Players', value: stats ? formatNumber(stats.monthly.players) : '—', hint: 'scored this month' },
    { label: 'Solved', value: stats ? `${stats.monthly.solvedPct}%` : '—', hint: 'of rounds' },
  ];

  return (
    <Container>
      <View
        style={{
          flexDirection: 'row',
          borderTopWidth: 1,
          borderBottomWidth: 1,
          borderColor: colors.border,
        }}
      >
        {items.map((item, index) => (
          <View
            key={item.label}
            style={{
              flex: 1,
              paddingVertical: compact ? spacing[5] : spacing[6],
              paddingLeft: index === 0 ? 0 : compact ? spacing[3] : spacing[6],
              paddingRight: compact ? spacing[3] : spacing[6],
              borderLeftWidth: index === 0 ? 0 : 1,
              borderLeftColor: colors.border,
            }}
          >
            <Text variant={compact ? 'h2' : 'stat'}>{item.value}</Text>
            <Eyebrow style={{ marginTop: 4 }}>{item.label}</Eyebrow>
            {!compact ? (
              <Text variant="small" tone="muted" style={{ marginTop: 2 }}>
                {item.hint}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    </Container>
  );
}
