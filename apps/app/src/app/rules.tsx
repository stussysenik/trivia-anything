import { View, useWindowDimensions } from 'react-native';

import { HOW_TO_PLAY, RULES } from '@trivia/content';
import { COMMANDS } from '@trivia/game';
import {
  Container,
  Eyebrow,
  Kbd,
  Row,
  Rule,
  Text,
  spacing,
  useTheme,
} from '@trivia/ui';

import { LinkButton } from '@/components/link-button';
import { Page } from '@/components/page';

function SectionTitle({ index, children }: { index: string; children: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing[3], marginBottom: spacing[3] }}>
      <Text variant="mono" tone="muted">
        {index}
      </Text>
      <Text variant="h2">{children}</Text>
    </View>
  );
}

function Paragraph({ children }: { children: React.ReactNode }) {
  return (
    <Text variant="body" tone="muted" style={{ lineHeight: 27 }}>
      {children}
    </Text>
  );
}

export default function RulesScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const mobile = width < 768;

  return (
    <Page>
      <Container width="reading" style={{ paddingTop: spacing[9], paddingBottom: spacing[10] }}>
        <View style={{ gap: spacing[3], marginBottom: spacing[8] }}>
          <Eyebrow>How to play</Eyebrow>
          <Text variant="h1">45 seconds. One question.</Text>
          <Text variant="quote" tone="muted">
            TriviaRoyale is a chat room with a scoreboard. Read, type, be first.
          </Text>
        </View>

        <View style={{ flexDirection: mobile ? 'column' : 'row', gap: spacing[5], marginBottom: spacing[9] }}>
          {HOW_TO_PLAY.map((step, index) => (
            <View key={step.title} style={{ flex: 1, gap: 6 }}>
              <Text variant="mono" tone="primary">
                0{index + 1}
              </Text>
              <Text variant="h3">{step.title}</Text>
              <Text variant="small" tone="muted">
                {step.body}
              </Text>
            </View>
          ))}
        </View>

        <Rule />
        <View style={{ paddingVertical: spacing[7], gap: spacing[3] }}>
          <SectionTitle index="01">Answering</SectionTitle>
          {RULES.answering.map((line) => (
            <Paragraph key={line}>{line}</Paragraph>
          ))}
        </View>

        <Rule />
        <View style={{ paddingVertical: spacing[7], gap: spacing[3] }}>
          <SectionTitle index="02">Hints</SectionTitle>
          {RULES.hints.map((line) => (
            <Paragraph key={line}>{line}</Paragraph>
          ))}
        </View>

        <Rule />
        <View style={{ paddingVertical: spacing[7], gap: spacing[3] }}>
          <SectionTitle index="03">Points</SectionTitle>
          <View style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
            {RULES.points.map((row) => (
              <View
                key={row.label}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: spacing[3],
                  paddingVertical: spacing[3],
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}
              >
                <Text variant="small" tone="muted" style={{ flex: 1 }}>
                  {row.label}
                </Text>
                <Text variant="bodyStrong" style={{ fontVariant: ['tabular-nums'] }}>
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
          <Paragraph>
            A question counts as easy or hard once it was played more than 3 times. Points are
            rounded to 10.
          </Paragraph>
        </View>

        <Rule />
        <View style={{ paddingVertical: spacing[7], gap: spacing[3] }}>
          <SectionTitle index="04">Streaks</SectionTitle>
          {RULES.streaks.map((line) => (
            <Paragraph key={line}>{line}</Paragraph>
          ))}
        </View>

        <Rule />
        <View style={{ paddingVertical: spacing[7], gap: spacing[3] }}>
          <SectionTitle index="05">Commands</SectionTitle>
          <Paragraph>
            Type these in the chat. <Kbd>/</Kbd> opens the list there too, and <Kbd>@</Kbd> mentions a
            player.
          </Paragraph>
          <View style={{ gap: spacing[2], marginTop: spacing[2] }}>
            {COMMANDS.map((command) => (
              <Row key={command.name} gap={3} align="flex-start">
                <Text variant="mono" tone="primary" style={{ width: 90 }}>
                  /{command.name}
                </Text>
                <Text variant="small" tone="muted" style={{ flex: 1 }}>
                  {command.help}
                </Text>
              </Row>
            ))}
          </View>
        </View>

        <Rule />
        <View style={{ paddingVertical: spacing[7], gap: spacing[3] }}>
          <SectionTitle index="06">Fair play</SectionTitle>
          {RULES.fairPlay.map((line) => (
            <Paragraph key={line}>{line}</Paragraph>
          ))}
        </View>

        <View style={{ marginTop: spacing[6] }}>
          <LinkButton href="/play" label="Play now" iconRight="arrow-right" />
        </View>
      </Container>
    </Page>
  );
}
