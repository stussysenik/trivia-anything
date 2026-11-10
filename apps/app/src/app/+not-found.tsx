import { View } from 'react-native';

import { Container, Eyebrow, Text, spacing } from '@trivia/ui';

import { LinkButton } from '@/components/link-button';
import { Page } from '@/components/page';

export default function NotFoundScreen() {
  return (
    <Page>
      <Container width="reading" style={{ paddingVertical: spacing[11], gap: spacing[4] }}>
        <Eyebrow>404</Eyebrow>
        <Text variant="h1">This room does not exist.</Text>
        <Text variant="body" tone="muted" style={{ maxWidth: 460 }}>
          The link may be old, or the question may have moved on. The room at the front is still open.
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing[2] }}>
          <LinkButton href="/" label="Go home" iconRight="arrow-right" />
          <LinkButton href="/play" label="Play" variant="secondary" />
        </View>
      </Container>
    </Page>
  );
}
