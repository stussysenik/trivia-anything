import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text, spacing, useTheme } from '@trivia/ui';
import { formatClock, type ChatMessage } from '@trivia/game';

import { useRoom } from '@/lib/room';
import { useSession } from '@/lib/session';

function MessageRow({ message, mine }: { message: ChatMessage; mine: boolean }) {
  const { colors } = useTheme();
  const isChat = message.kind === 'chat';
  const system = message.kind === 'system' || message.kind === 'notice';

  return (
    <View
      style={{
        flexDirection: 'row',
        gap: spacing[2],
        paddingHorizontal: spacing[2],
        paddingVertical: 3,
        borderRadius: 4,
        backgroundColor: message.kind === 'announce' ? colors.highlight : 'transparent',
        borderLeftWidth: message.kind === 'notice' ? 2 : 0,
        borderLeftColor: colors.primary,
      }}
    >
      <Text
        variant="mono"
        tone="muted"
        style={{ width: 34, fontSize: 10, lineHeight: 17, fontVariant: ['tabular-nums'] }}
      >
        {formatClock(message.at)}
      </Text>
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: 6 }}>
        {isChat && message.name ? (
          <Text
            variant="small"
            style={{
              fontWeight: '600',
              color: mine ? colors.primaryStrong : colors.text,
            }}
          >
            {message.name}
          </Text>
        ) : null}
        <Text
          variant="small"
          tone={system ? 'muted' : 'default'}
          style={{
            flexShrink: 1,
            fontStyle: message.kind === 'system' ? 'italic' : 'normal',
            lineHeight: 19,
          }}
        >
          {message.text}
        </Text>
      </View>
    </View>
  );
}

export function ChatPanel({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const { messages } = useRoom();
  const { player } = useSession();
  // React Native 0.88 types ScrollView as a function component; a small structural
  // handle keeps the imperative scroll typed without leaking RN internals.
  const scrollRef = useRef<{ scrollToEnd: (options?: { animated?: boolean }) => void } | null>(null);
  const [pinned, setPinned] = useState(true);

  useEffect(() => {
    if (pinned) scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages.length, pinned]);

  return (
    <View style={[{ flex: 1, minHeight: 0, backgroundColor: colors.bg }, style]}>
      <ScrollView
        ref={(node) => {
          scrollRef.current = (node as unknown as { scrollToEnd: (options?: { animated?: boolean }) => void }) ?? null;
        }}
        onScroll={(event) => {
          const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
          setPinned(contentSize.height - (contentOffset.y + layoutMeasurement.height) < 90);
        }}
        scrollEventThrottle={120}
        contentContainerStyle={{ paddingVertical: spacing[3], paddingHorizontal: spacing[2], gap: 1, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        accessibilityLabel="Chat"
      >
        {messages.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: spacing[6] }}>
            <Text variant="body" tone="muted" align="center">
              The room is listening.
            </Text>
            <Text variant="small" tone="muted" align="center">
              Say hello — or wait for the question.
            </Text>
          </View>
        ) : (
          messages.map((message) => (
            <MessageRow key={message.id} message={message} mine={message.playerId === player?.id} />
          ))
        )}
      </ScrollView>
      {!pinned ? (
        <View
          style={{
            position: 'absolute',
            bottom: spacing[3],
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 999,
              paddingHorizontal: spacing[3],
              paddingVertical: 4,
            }}
          >
            <Text variant="small" tone="muted">
              New messages below
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}
