import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Card, Eyebrow, Field, Row, Stack, Text, spacing, useTheme } from '@trivia/ui';

import { useSession } from '@/lib/session';

/** The only onboarding: pick the name you will be known by in the room. */
export function JoinCard({ compact = false }: { compact?: boolean }) {
  const { colors } = useTheme();
  const { name, setName, join, busy, error, suggestName, signedIn } = useSession();
  const [localError, setLocalError] = useState<string | null>(null);

  if (signedIn) return null;

  const submit = async () => {
    setLocalError(null);
    const ok = await join(name);
    if (!ok) setLocalError('Could not join with that name.');
  };

  return (
    <Card
      pad={compact ? 4 : 6}
      style={{ borderColor: colors.border, backgroundColor: colors.surface, gap: spacing[3] }}
    >
      <Stack gap={2}>
        <Eyebrow>Join the room</Eyebrow>
        <Text variant={compact ? 'h3' : 'h2'}>You get a name. No sign-up.</Text>
        <Text variant="small" tone="muted">
          Capitals and punctuation do not matter when you answer. Your name is your account on this device.
        </Text>
      </Stack>

      <Field
        label="Your name"
        value={name}
        onChangeText={setName}
        onSubmitEditing={() => void submit()}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        placeholder="quietOtter3"
        returnKeyType="go"
        error={localError ?? error}
      />

      <Row gap={2} wrap>
        <Button
          label={busy ? 'Joining…' : 'Join the room'}
          onPress={() => void submit()}
          variant="primary"
          loading={busy}
          iconRight="arrow-right"
        />
        <Button label="Another name" variant="ghost" onPress={suggestName} disabled={busy} />
      </Row>

      <View style={{ height: 1, backgroundColor: colors.border }} />

      <Text variant="small" tone="muted">
        Free, no e-mail, no password. Clearing your browser data starts a fresh name.
      </Text>
    </Card>
  );
}

/** A slim inline version for the bottom of the room on small screens. */
export function JoinBar() {
  const { colors } = useTheme();
  const { name, setName, join, busy, error, suggestName, signedIn } = useSession();
  if (signedIn) return null;

  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: colors.surface,
        padding: spacing[3],
        gap: 6,
      }}
    >
      <Row gap={2} align="flex-end">
        <View style={{ flex: 1 }}>
          <Field
            value={name}
            onChangeText={setName}
            onSubmitEditing={() => void join(name)}
            placeholder="Your name"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            returnKeyType="go"
            accessibilityLabel="Your name"
          />
        </View>
        <Button
          label={busy ? 'Joining' : 'Join'}
          variant="primary"
          onPress={() => void join(name)}
          loading={busy}
          iconRight="arrow-right"
        />
      </Row>
      <Row justify="space-between" gap={2}>
        <Text variant="small" tone={error ? 'negative' : 'muted'} numberOfLines={1} style={{ flex: 1 }}>
          {error ?? 'No sign-up. Pick a name and play.'}
        </Text>
        <Pressable onPress={suggestName} accessibilityRole="button">
          <Text variant="small" tone="primary">
            Another name
          </Text>
        </Pressable>
      </Row>
    </View>
  );
}
