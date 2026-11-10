import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import { SITE } from '@trivia/content';
import { Container, Row, Rule, Text, Wordmark, spacing, useTheme } from '@trivia/ui';

export function SiteFooter() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        marginTop: 'auto',
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: colors.bg,
      }}
    >
      <Container style={{ paddingVertical: spacing[8], gap: spacing[6] }}>
        <Row justify="space-between" align="flex-start" wrap gap={6}>
          <View style={{ gap: spacing[2] }}>
            <Wordmark size={15} />
            <Text variant="small" tone="muted">
              TriviaRoyale · since {SITE.since}
            </Text>
          </View>
          <Row gap={5} wrap>
            {SITE.footer.map((item) => (
              <Link key={item.href} href={item.href as never} asChild>
                <Pressable accessibilityRole="link">
                  <Text variant="small" tone="muted" style={{ textDecorationLine: 'underline' }}>
                    {item.label}
                  </Text>
                </Pressable>
              </Link>
            ))}
          </Row>
        </Row>
        <Rule />
        <Row justify="space-between" wrap gap={3}>
          <Text variant="small" tone="muted">
            An independent realtime implementation, built with Expo, Bun and Turso.
          </Text>
          <Text variant="small" tone="muted">
            © 2026 TriviaRoyale
          </Text>
        </Row>
      </Container>
    </View>
  );
}
