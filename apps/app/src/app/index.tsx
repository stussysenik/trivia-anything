import { useEffect, useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, View, useWindowDimensions } from 'react-native';

import { BLOG_POSTS, HOW_TO_PLAY } from '@trivia/content';
import {
  Card,
  Container,
  Eyebrow,
  Icon,
  LiveDot,
  Row,
  Text,
  spacing,
  useTheme,
} from '@trivia/ui';
import { formatDate, formatNumber, type LeaderboardRow } from '@trivia/game';

import { LinkButton } from '@/components/link-button';
import { LeaderboardTable } from '@/components/leaderboard-table';
import { Page } from '@/components/page';
import { Section } from '@/components/section';
import { StatStrip } from '@/components/stat-strip';
import { fetchLeaderboard } from '@/lib/api';
import { useRoom } from '@/lib/room';

export default function HomeScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { snapshot } = useRoom();
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);

  const mobile = width < 768;
  const online = snapshot?.online ?? 0;

  useEffect(() => {
    let active = true;
    fetchLeaderboard('month', 5)
      .then((result) => {
        if (active) setRows(result);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Page>
      <View style={{ paddingTop: mobile ? 56 : 88, paddingBottom: mobile ? 40 : 64 }}>
        <Container width="narrow">
          <View style={{ alignItems: 'center', gap: mobile ? 20 : 24 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing[2],
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 999,
                paddingHorizontal: spacing[3],
                paddingVertical: 5,
                backgroundColor: colors.surface,
              }}
            >
              <LiveDot />
              <Text variant="micro" tone="muted">
                {online > 0
                  ? `${online} ${online === 1 ? 'player' : 'players'} online now`
                  : 'A live trivia room · since 2015'}
              </Text>
            </View>

            <Text variant={mobile ? 'title' : 'display'} align="center">
              TriviaRoyale
            </Text>

            <Text
              variant={mobile ? 'body' : 'quote'}
              tone="muted"
              align="center"
              style={{ maxWidth: 620 }}
            >
              A trivia game that never ends. The first player to answer correctly wins the round.
            </Text>

            <Row gap={2} wrap justify="center">
              <LinkButton href="/play" label="Play now" size="lg" iconRight="arrow-right" />
              <LinkButton href="/rules" label="How to play" size="lg" variant="ghost" />
            </Row>

            <Text variant="small" tone="muted" align="center">
              Free, and no sign-up needed: you get a name when you join.
            </Text>
          </View>
        </Container>
      </View>

      <StatStrip stats={snapshot?.stats ?? null} />
      <View style={{ height: mobile ? 24 : 40 }} />

      <Section
        eyebrow="How to play"
        title="Four rules. One winner."
        description="The room runs itself. A question appears, everyone answers at once, and the fastest correct answer takes the round."
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: mobile ? 24 : 32 }}>
          {HOW_TO_PLAY.map((step, index) => (
            <View
              key={step.title}
              style={{
                flexGrow: 1,
                flexBasis: mobile ? '100%' : '22%',
                minWidth: mobile ? '100%' : 190,
                borderTopWidth: 1,
                borderTopColor: colors.border,
                paddingTop: spacing[4],
                gap: spacing[2],
              }}
            >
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
      </Section>

      <Section
        eyebrow="This month"
        title="Top players"
        action={<LinkButton href="/leaderboard" label="Leaderboard" size="sm" variant="secondary" iconRight="arrow-right" />}
      >
        {rows.length === 0 && !loading ? (
          <Card pad={6} style={{ gap: spacing[3] }}>
            <Text variant="h3">The month is young.</Text>
            <Text variant="body" tone="muted">
              No rounds have been scored yet. Play one and the table starts with you.
            </Text>
            <LinkButton href="/play" label="Play a round" size="sm" iconRight="arrow-right" />
          </Card>
        ) : (
          <LeaderboardTable rows={rows} loading={loading} />
        )}
      </Section>

      <Section
        eyebrow="From the room"
        title="Notes and changes"
        action={<LinkButton href="/blog" label="All posts" size="sm" variant="ghost" iconRight="arrow-up-right" />}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: mobile ? 16 : 24 }}>
          {BLOG_POSTS.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}` as never} asChild>
              <Pressable
                accessibilityRole="link"
                style={({ pressed }) => ({
                  flexGrow: 1,
                  flexBasis: mobile ? '100%' : '46%',
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <Card pad={6} style={{ gap: spacing[3], height: '100%' }}>
                  <Row gap={2}>
                    <Text variant="micro" tone="muted">
                      {formatDate(post.date)}
                    </Text>
                    <Text variant="micro" tone="muted">
                      ·
                    </Text>
                    <Text variant="micro" tone="muted">
                      {post.readingMinutes} min read
                    </Text>
                  </Row>
                  <Text variant="h2">{post.title}</Text>
                  <Text variant="small" tone="muted" style={{ lineHeight: 22 }}>
                    {post.excerpt}
                  </Text>
                  <Row gap={2} style={{ marginTop: 'auto', paddingTop: spacing[2] }}>
                    <Text variant="small" tone="primary">
                      Read the post
                    </Text>
                    <Icon name="arrow-up-right" size={14} color={colors.primary} />
                  </Row>
                </Card>
              </Pressable>
            </Link>
          ))}
        </View>
      </Section>

      <View style={{ backgroundColor: colors.sunken, borderTopWidth: 1, borderTopColor: colors.border }}>
        <Container>
          <View
            style={{
              paddingVertical: mobile ? 56 : 80,
              alignItems: 'center',
              gap: mobile ? 16 : 20,
            }}
          >
            <Eyebrow>The room is open</Eyebrow>
            <Text variant={mobile ? 'h1' : 'title'} align="center" style={{ maxWidth: 620 }}>
              One question. Everyone at once.
            </Text>
            <Text variant="body" tone="muted" align="center" style={{ maxWidth: 460 }}>
              45 seconds on the clock. Three hints if you need them. The fastest correct answer wins
              the round and the room keeps going.
            </Text>
            <Row gap={3} wrap justify="center">
              <LinkButton href="/play" label="Play now" size="lg" iconRight="arrow-right" />
              <Text variant="small" tone="muted">
                {snapshot ? `${formatNumber(snapshot.stats.total.rounds)} rounds played so far` : ''}
              </Text>
            </Row>
          </View>
        </Container>
      </View>
    </Page>
  );
}
