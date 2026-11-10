import { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View, useWindowDimensions } from 'react-native';

import {
  COMMANDS,
  canSubmit,
  cooldownRemaining,
  createComposer,
  reduceComposer,
  type ComposerEvent,
  type ComposerState,
} from '@trivia/game';
import { Icon, Kbd, Text, fonts, radii, spacing, useTheme } from '@trivia/ui';

import { useRoom } from '@/lib/room';
import { useNow } from '@/lib/use-now';

/** Chat is the game: every message is an answer attempt or a slash command. */
export function Composer() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { sendText, snapshot } = useRoom();
  const [state, setState] = useState<ComposerState>(createComposer);
  const now = useNow(200);

  const names = useMemo(() => snapshot?.players.map((player) => player.name) ?? [], [snapshot?.players]);

  const dispatch = (event: ComposerEvent) => {
    setState((current) => reduceComposer(current, event, names));
  };

  useEffect(() => {
    if (state.status === 'cooldown') dispatch({ type: 'TICK', now: Date.now() });
  }, [now]);

  const send = () => {
    if (!canSubmit(state, Date.now())) return;
    const ok = sendText(state.value);
    if (ok) dispatch({ type: 'SENT', now: Date.now() });
    else dispatch({ type: 'FAILED', message: 'Not connected. Try again in a moment.' });
  };

  const remaining = cooldownRemaining(state, now);
  const paletteOpen = state.mode === 'command' && state.matches.length > 0;
  const mentionOpen = state.mode === 'mention' && state.matches.length > 0;

  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[3],
        gap: spacing[2],
      }}
    >
      {paletteOpen ? (
        <View
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radii.md,
            backgroundColor: colors.surface,
            overflow: 'hidden',
          }}
        >
          {state.matches.map((name, index) => {
            const command = COMMANDS.find((entry) => entry.name === name);
            const active = index === state.selected;
            return (
              <Pressable
                key={name}
                onPress={() => {
                  dispatch({ type: 'SELECT', index });
                  dispatch({ type: 'ACCEPT' });
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing[3],
                  paddingHorizontal: spacing[3],
                  paddingVertical: spacing[2],
                  backgroundColor: active ? colors.highlight : 'transparent',
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: colors.border,
                }}
              >
                <Text variant="mono" tone="primary">
                  /{name}
                </Text>
                <Text variant="small" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
                  {command?.help ?? ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {mentionOpen ? (
        <View
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radii.md,
            backgroundColor: colors.surface,
            flexDirection: 'row',
            flexWrap: 'wrap',
            padding: spacing[2],
            gap: spacing[2],
          }}
        >
          {state.matches.map((name, index) => (
            <Pressable
              key={name}
              onPress={() => {
                dispatch({ type: 'SELECT', index });
                dispatch({ type: 'ACCEPT' });
              }}
              style={{
                paddingHorizontal: spacing[2],
                paddingVertical: 4,
                borderRadius: radii.sm,
                backgroundColor: index === state.selected ? colors.highlight : colors.sunken,
              }}
            >
              <Text variant="small">@{name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing[2],
            borderWidth: 1,
            borderColor: state.status === 'error' ? colors.negative : colors.border,
            borderRadius: radii.md,
            backgroundColor: colors.bg,
            paddingLeft: spacing[3],
            minHeight: 44,
          }}
        >
          {!width || width >= 480 ? (
            <Text variant="mono" tone="muted" style={{ fontSize: 12 }}>
              /
            </Text>
          ) : null}
          <TextInput
            value={state.value}
            onChangeText={(value) => dispatch({ type: 'INPUT', value, now: Date.now() })}
            onSubmitEditing={send}
            onKeyPress={(event) => {
              const key = event.nativeEvent.key;
              if (key === 'ArrowUp') dispatch({ type: 'MOVE', delta: -1 });
              if (key === 'ArrowDown') dispatch({ type: 'MOVE', delta: 1 });
              if (key === 'Tab' && (paletteOpen || mentionOpen)) {
                dispatch({ type: 'ACCEPT' });
              }
            }}
            placeholder="Your answer…"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            maxLength={200}
            returnKeyType="send"
            enterKeyHint="send"
            accessibilityLabel="Your answer"
            style={{
              flex: 1,
              color: colors.text,
              fontFamily: fonts.sans,
              fontSize: 16,
              paddingVertical: spacing[2],
            }}
          />
          <Pressable
            onPress={send}
            accessibilityRole="button"
            accessibilityLabel="Send answer"
            disabled={!state.value.trim()}
            style={{
              width: 38,
              height: 38,
              marginRight: 3,
              borderRadius: radii.sm,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: state.value.trim() ? colors.primary : colors.sunken,
            }}
          >
            <Icon
              name="send"
              size={16}
              color={state.value.trim() ? colors.onPrimary : colors.muted}
            />
          </Pressable>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], paddingHorizontal: 2 }}>
        <Text variant="small" tone={remaining > 0 ? 'warning' : 'muted'} numberOfLines={1} style={{ flex: 1 }}>
          {remaining > 0
            ? `One answer at a time. ${(remaining / 1000).toFixed(1)}s.`
            : state.status === 'error'
              ? (state.error ?? 'Could not send.')
              : 'First correct answer wins the round.'}
        </Text>
        <Kbd>/</Kbd>
        <Text variant="small" tone="muted">
          for commands
        </Text>
      </View>
    </View>
  );
}
