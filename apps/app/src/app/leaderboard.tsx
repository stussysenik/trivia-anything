import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Container, Eyebrow, Row, Text, radii, spacing, useTheme } from '@trivia/ui';
import { formatMonth, type LeaderboardPeriod, type LeaderboardRow } from '@trivia/game';

import { LeaderboardTable } from '@/components/leaderboard-table';
import { Page } from '@/components/page';
import { fetchLeaderboard } from '@/lib/api';
import { useRoom } from '@/lib/room';
import { useSession } from '@/lib/session';

const PERIODS: Array<{ key: LeaderboardPeriod; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'all', label: 'All time' },
];

export default function LeaderboardScreen() {
  const { colors } = useTheme();
  const { snapshot } = useRoom();
  const { player } = useSession();
  const [period, setPeriod] = useState<LeaderboardPeriod>('month');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLeaderboard(period, 25)
      .then((result) => {
        if (active) setRows(result);
      })
      .catch(() => {
        if (active) setRows([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period]);

  const now = new Date();
  const heading = period === 'all' ? 'All time' : period === 'month' ? formatMonth(now.getUTCFullYear(), now.getUTCMonth()) : null;

  return (
    <Page>
      <Container width="narrow" style={{ paddingTop: spacing[9], paddingBottom: spacing[11] }}>
        <View style={{ gap: spacing[3], marginBottom: spacing[7] }}>
          <Eyebrow>Leaderboard</Eyebrow>
          <Text variant="h1">Anyone can be first.</Text>
          <Text variant="body" tone="muted" style={{ maxWidth: 560 }}>
            Every scored round counts. Days start at midnight UTC, and a round only scores for the
            player who answered first.
          </Text>
        </View>

        <Row gap={2} wrap style={{ marginBottom: spacing[4] }}>
          {PERIODS.map((entry) => {
            const active = entry.key === period;
            return (
              <Pressable
                key={entry.key}
                onPress={() => setPeriod(entry.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={{
                  paddingHorizontal: spacing[4],
                  paddingVertical: spacing[2],
                  borderRadius: radii.md,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? colors.highlight : colors.surface,
                }}
              >
                <Text variant="small" tone={active ? 'primary' : 'muted'} style={{ fontWeight: active ? '600' : '400' }}>
                  {entry.label}
                </Text>
              </Pressable>
            );
          })}
        </Row>

        {heading ? (
          <Text variant="small" tone="muted" style={{ marginBottom: spacing[3] }}>
            {heading}
          </Text>
        ) : null}

        <LeaderboardTable
          rows={rows}
          loading={loading}
          highlightId={player?.id ?? snapshot?.me?.id ?? null}
          emptyLabel="No scored rounds in this period yet."
        />

        <Text variant="small" tone="muted" style={{ marginTop: spacing[5] }}>
          Average is points per won round. Fastest is the winning answer time.
        </Text>
      </Container>
    </Page>
  );
}
