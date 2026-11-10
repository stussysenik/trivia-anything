import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import {
  Avatar,
  Badge,
  Container,
  Eyebrow,
  Row,
  Rule,
  Text,
  spacing,
  useTheme,
} from '@trivia/ui';
import { formatDate, formatMs, formatNumber } from '@trivia/game';

import { LinkButton } from '@/components/link-button';
import { Page } from '@/components/page';
import { fetchPlayer, type PlayerProfile } from '@/lib/api';

export default function PlayerScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ name?: string }>();
  const rawName = Array.isArray(params.name) ? params.name[0] : params.name;
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!rawName) return;
    let active = true;
    setLoading(true);
    fetchPlayer(rawName)
      .then((result) => {
        if (active) setProfile(result);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rawName]);

  if (loading) {
    return (
      <Page>
        <View style={{ paddingVertical: spacing[12], alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Page>
    );
  }

  if (!profile) {
    return (
      <Page>
        <Container width="reading" style={{ paddingVertical: spacing[10], gap: spacing[4] }}>
          <Eyebrow>Not found</Eyebrow>
          <Text variant="h1">No player by that name.</Text>
          <Text variant="body" tone="muted">
            Names are unique and case is ignored. Check the leaderboard for the exact spelling.
          </Text>
          <LinkButton href="/leaderboard" label="Back to the leaderboard" variant="secondary" />
        </Container>
      </Page>
    );
  }

  const player = profile.player;
  const average = player.wins > 0 ? Math.round(player.points / player.wins) : 0;

  const stats = [
    { label: 'Points', value: formatNumber(player.points) },
    { label: 'Rounds won', value: formatNumber(player.wins) },
    { label: 'Average', value: formatNumber(average) },
    { label: 'Fastest', value: formatMs(player.fastestMs) },
    { label: 'Best streak', value: formatNumber(profile.bestStreak) },
  ];

  return (
    <Page>
      <Container width="narrow" style={{ paddingTop: spacing[9], paddingBottom: spacing[10] }}>
        <Row gap={4} align="flex-start" wrap style={{ marginBottom: spacing[6] }}>
          <Avatar name={player.name} size={72} />
          <View style={{ gap: 6, flexShrink: 1 }}>
            <Eyebrow>Player</Eyebrow>
            <Text variant="h1">{player.name}</Text>
            <Row gap={2} wrap>
              <Badge tone="neutral">Joined {formatDate(new Date(profile.createdAt).toISOString())}</Badge>
              {player.streak > 0 ? <Badge tone="warning">{player.streak} in a row</Badge> : null}
            </Row>
          </View>
        </Row>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            borderTopWidth: 1,
            borderTopColor: colors.border,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}
        >
          {stats.map((stat) => (
            <View key={stat.label} style={{ flexGrow: 1, minWidth: 110, paddingVertical: spacing[4] }}>
              <Text variant="stat" style={{ fontSize: 24 }}>
                {stat.value}
              </Text>
              <Eyebrow style={{ marginTop: 2 }}>{stat.label}</Eyebrow>
            </View>
          ))}
        </View>

        <View style={{ marginTop: spacing[7], gap: spacing[3] }}>
          <Row justify="space-between">
            <Text variant="h2">Recent wins</Text>
            <LinkButton href="/leaderboard" label="Leaderboard" size="sm" variant="ghost" />
          </Row>

          {profile.recent.length === 0 ? (
            <Text variant="body" tone="muted">
              No won rounds yet. The room is patient.
            </Text>
          ) : (
            profile.recent.map((round, index) => (
              <View key={round.id}>
                {index > 0 ? <Rule /> : null}
                <View style={{ paddingVertical: spacing[3], gap: 4 }}>
                  <Row justify="space-between" gap={3}>
                    <Text variant="small" tone="primary">
                      {round.category}
                    </Text>
                    <Text variant="mono" tone="muted" style={{ fontSize: 10 }}>
                      {formatDate(new Date(round.endedAt).toISOString())}
                    </Text>
                  </Row>
                  <Text variant="bodyStrong" numberOfLines={2}>
                    {round.prompt}
                  </Text>
                  <Row gap={3}>
                    <Text variant="small" tone="muted">
                      +{formatNumber(round.points)} points
                    </Text>
                    <Text variant="small" tone="muted">
                      {formatMs(round.elapsedMs)}
                    </Text>
                    {round.hints > 0 ? (
                      <Text variant="small" tone="muted">
                        {round.hints} hints
                      </Text>
                    ) : null}
                  </Row>
                </View>
              </View>
            ))
          )}
        </View>
      </Container>
    </Page>
  );
}
