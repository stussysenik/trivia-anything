import { Pressable, View, useWindowDimensions } from 'react-native';

import {
  Avatar,
  Badge,
  Button,
  Eyebrow,
  Row,
  Text,
  radii,
  spacing,
  useTheme,
} from '@trivia/ui';
import { COOLDOWN_MS, REVEAL_MS, formatNumber, formatSeconds } from '@trivia/game';

import { useRoom } from '@/lib/room';
import { useNow } from '@/lib/use-now';

/** The stage owns the round's three visible states: question, result, lobby. */
export function GameStage() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { snapshot, vote, requestStart, serverOffset } = useRoom();
  const clock = useNow(200);
  const now = clock + serverOffset;

  if (!snapshot) {
    return (
      <View
        style={{
          minHeight: 220,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <Text variant="body" tone="muted">
          Connecting to the room…
        </Text>
      </View>
    );
  }

  const round = snapshot.round;
  const remaining = Math.max(0, round.endsAt - now);
  const isQuestion = round.phase === 'question';
  const isResult = round.phase === 'reveal' || round.phase === 'cooldown';
  const windowMs = isQuestion ? round.durationMs : round.phase === 'reveal' ? REVEAL_MS : COOLDOWN_MS;
  const progress = Math.max(0, Math.min(1, remaining / Math.max(windowMs, 1)));
  const urgent = isQuestion && remaining <= 10_000;
  const mobile = width < 768;

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingTop: mobile ? spacing[7] : spacing[9],
        paddingBottom: mobile ? spacing[7] : spacing[9],
        paddingHorizontal: spacing[4],
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: mobile ? 220 : 270,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {round.phase === 'lobby' ? (
        <View style={{ alignItems: 'center', gap: spacing[3], maxWidth: 420 }}>
          <Eyebrow>The room is quiet</Eyebrow>
          <Text variant="h2" align="center">
            Waiting for the next question
          </Text>
          <Text variant="small" tone="muted" align="center">
            The round starts as soon as a player is in the room.
          </Text>
          <Button label="Start the room" variant="secondary" onPress={requestStart} iconRight="arrow-right" />
        </View>
      ) : null}

      {isQuestion ? (
        <View style={{ alignItems: 'center', gap: spacing[4], maxWidth: 640 }}>
          {round.category ? <Badge tone="primary">{round.category}</Badge> : null}
          <Text variant={mobile ? 'h2' : 'h1'} align="center" style={{ maxWidth: 560 }}>
            {round.prompt}
          </Text>
          <Text
            variant="h3"
            tone="muted"
            align="center"
            style={{ letterSpacing: 4, fontSize: mobile ? 17 : 20, lineHeight: 30 }}
          >
            {round.mask}
          </Text>
          <Row gap={2} justify="center">
            <Text variant="small" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
              {Math.ceil(remaining / 1000)}s left
            </Text>
            <Text variant="small" tone="muted">
              ·
            </Text>
            <Text variant="small" tone="muted">
              {round.hints} of {snapshot.config.maxHints} hints
            </Text>
          </Row>
        </View>
      ) : null}

      {isResult ? (
        <View style={{ alignItems: 'center', gap: spacing[4], maxWidth: 620 }}>
          <Eyebrow>{round.outcome === 'solved' ? 'Solved' : 'Time is up'}</Eyebrow>
          <Text variant={mobile ? 'h1' : 'title'} align="center">
            {round.answer}
          </Text>

          {round.winner ? (
            <Row gap={2} justify="center" wrap>
              <Avatar name={round.winner.name} size={28} />
              <Text variant="body" tone="muted">
                <Text variant="bodyStrong">{round.winner.name}</Text> knew it in{' '}
                {formatSeconds(round.winner.elapsedMs)}
              </Text>
            </Row>
          ) : (
            <Text variant="body" tone="muted">
              Nobody found it this time.
            </Text>
          )}

          {round.winner ? (
            <Row gap={2} justify="center" wrap>
              <Badge tone="positive">+{formatNumber(round.winner.points)} points</Badge>
              {round.winner.hints > 0 ? (
                <Badge tone="neutral">−{round.winner.hints * 50} hints</Badge>
              ) : null}
              {round.winner.streakBonus > 0 ? (
                <Badge tone="warning">+{round.winner.streakBonus} streak</Badge>
              ) : null}
            </Row>
          ) : null}

          <Row gap={2} justify="center" style={{ marginTop: spacing[1] }}>
            <Pressable
              onPress={() => vote('up')}
              accessibilityRole="button"
              accessibilityLabel="Good question"
              style={{
                paddingHorizontal: spacing[3],
                paddingVertical: 6,
                borderRadius: radii.sm,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text variant="small" tone="muted">
                Good question
              </Text>
            </Pressable>
            <Pressable
              onPress={() => vote('down')}
              accessibilityRole="button"
              accessibilityLabel="Report a problem with this question"
              style={{
                paddingHorizontal: spacing[3],
                paddingVertical: 6,
                borderRadius: radii.sm,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text variant="small" tone="muted">
                Needs work
              </Text>
            </Pressable>
          </Row>

          <Text variant="small" tone="muted">
            Next question in {Math.ceil(remaining / 1000)}s
          </Text>
        </View>
      ) : null}

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          backgroundColor: colors.sunken,
        }}
      >
        <View
          style={{
            width: `${progress * 100}%`,
            height: '100%',
            backgroundColor: urgent ? colors.negative : colors.primary,
          }}
        />
      </View>
    </View>
  );
}
