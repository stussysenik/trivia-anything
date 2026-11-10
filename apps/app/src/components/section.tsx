import { View, useWindowDimensions } from 'react-native';

import { Container, Eyebrow, Text } from '@trivia/ui';

/**
 * Editorial section rhythm: generous negative space, an eyebrow, a heading and
 * one hairline. Every page is composed from this block so spacing never drifts.
 */

export function Section({
  eyebrow,
  title,
  description,
  action,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const mobile = width < 768;
  return (
    <View style={{ paddingVertical: mobile ? 48 : 88 }}>
      <Container>
        <View
          style={{
            flexDirection: mobile ? 'column' : 'row',
            alignItems: mobile ? 'flex-start' : 'flex-end',
            justifyContent: 'space-between',
            gap: mobile ? 20 : 32,
            marginBottom: mobile ? 32 : 48,
          }}
        >
          <View style={{ gap: 10, flexShrink: 1, maxWidth: 640 }}>
            {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
            <Text variant="h1">{title}</Text>
            {description ? (
              <Text variant="body" tone="muted" style={{ maxWidth: 560 }}>
                {description}
              </Text>
            ) : null}
          </View>
          {action}
        </View>
        {children}
      </Container>
    </View>
  );
}
