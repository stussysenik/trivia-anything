import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import {
  Avatar,
  Eyebrow,
  Icon,
  LiveDot,
  Row,
  Rule,
  Text,
  radii,
  spacing,
  useTheme,
} from '@trivia/ui';
import { formatNumber, streakHeat } from '@trivia/game';

import { useRoom } from '@/lib/room';
import { useSession } from '@/lib/session';

function usePresence() {
  const { snapshot } = useRoom();
  const { player } = useSession();
  return { players: snapshot?.players ?? [], online: snapshot?.online ?? 0, meId: player?.id ?? null };
}

export function PlayerRail() {
  const { colors } = useTheme();
  const { players, online, meId } = usePresence();

  return (
    <View
      style={{
        width: 312,
        borderLeftWidth: 1,
        borderLeftColor: colors.border,
        backgroundColor: colors.bg,
        padding: spacing[5],
        gap: spacing[5],
      }}
    >
      <View style={{ gap: spacing[3] }}>
        <Row justify="space-between">
          <Eyebrow>In the room</Eyebrow>
          <Row gap={1}>
            <LiveDot />
            <Text variant="small" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
              {online}
            </Text>
          </Row>
        </Row>

        {players.length === 0 ? (
          <Text variant="small" tone="muted">
            You are the first one here. The room fills up as the link gets shared.
          </Text>
        ) : (
          <View style={{ gap: spacing[3] }}>
            {players.map((player) => {
              const heat = streakHeat(player.streak);
              return (
                <Link
                  key={player.id}
                  href={`/players/${encodeURIComponent(player.name)}` as never}
                  asChild
                >
                  <Pressable
                    accessibilityRole="link"
                    style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}
                  >
                    <Avatar name={player.name} size={26} online={player.online} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        variant="small"
                        numberOfLines={1}
                        style={{ fontWeight: player.id === meId ? '600' : '400' }}
                      >
                        {player.name}
                        {player.id === meId ? ' · you' : ''}
                      </Text>
                    </View>
                    {heat >= 2 ? <Icon name="flame" size={13} color={colors.warning} /> : null}
                    <Text
                      variant="mono"
                      tone="muted"
                      style={{ fontSize: 10, fontVariant: ['tabular-nums'] }}
                    >
                      {formatNumber(player.points)}
                    </Text>
                  </Pressable>
                </Link>
              );
            })}
          </View>
        )}
      </View>

      <Rule />

      <View style={{ gap: spacing[2] }}>
        <Eyebrow>How it works</Eyebrow>
        <Text variant="small" tone="muted">
          45 seconds. Everyone gets the same question. The first correct answer takes the round, and
          hints cost points.
        </Text>
        <Link href="/rules" asChild>
          <Pressable accessibilityRole="link">
            <Text variant="small" tone="primary">
              Read the rules
            </Text>
          </Pressable>
        </Link>
      </View>

      <Rule />

      <View style={{ gap: spacing[2] }}>
        <Eyebrow>Commands</Eyebrow>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {['/help', '/hint', '/next', '/vote', '/report'].map((command) => (
            <View
              key={command}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radii.sm,
                paddingHorizontal: 6,
                paddingVertical: 2,
              }}
            >
              <Text variant="mono" tone="muted" style={{ fontSize: 10 }}>
                {command}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export function PresenceStrip() {
  const { colors } = useTheme();
  const { players, online } = usePresence();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[2],
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.bg,
      }}
    >
      <LiveDot />
      <Text variant="small" tone="muted">
        {online} {online === 1 ? 'player' : 'players'} online
      </Text>
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {players.slice(0, 4).map((player, index) => (
          <View key={player.id} style={{ marginLeft: index === 0 ? 0 : -8 }}>
            <Avatar name={player.name} size={22} />
          </View>
        ))}
      </View>
    </View>
  );
}
