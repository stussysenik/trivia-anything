import { View } from 'react-native';

import { PRIVACY_SECTIONS } from '@trivia/content';
import { Container, Eyebrow, Rule, Text, spacing } from '@trivia/ui';

import { Page } from '@/components/page';

export default function PrivacyScreen() {
  return (
    <Page>
      <Container width="reading" style={{ paddingTop: spacing[9], paddingBottom: spacing[10] }}>
        <View style={{ gap: spacing[3], marginBottom: spacing[8] }}>
          <Eyebrow>Privacy</Eyebrow>
          <Text variant="h1">Small game, small footprint.</Text>
          <Text variant="body" tone="muted">
            No advertising, no tracking pixels, no third-party analytics on this build.
          </Text>
        </View>

        <View style={{ gap: spacing[6] }}>
          {PRIVACY_SECTIONS.map((section, index) => (
            <View key={section.title} style={{ gap: spacing[2] }}>
              {index > 0 ? <Rule style={{ marginBottom: spacing[4] }} /> : null}
              <Text variant="h3">{section.title}</Text>
              <Text variant="body" tone="muted" style={{ lineHeight: 27 }}>
                {section.body}
              </Text>
            </View>
          ))}
        </View>
      </Container>
    </Page>
  );
}
