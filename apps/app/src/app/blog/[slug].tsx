import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { getPost } from '@trivia/content';
import { Container, Eyebrow, Row, Rule, Text, spacing, useTheme } from '@trivia/ui';
import { formatDate } from '@trivia/game';

import { LinkButton } from '@/components/link-button';
import { Page } from '@/components/page';

export default function BlogPostScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ slug?: string }>();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const post = slug ? getPost(slug) : undefined;

  if (!post) {
    return (
      <Page>
        <Container width="reading" style={{ paddingVertical: spacing[10], gap: spacing[4] }}>
          <Eyebrow>Not found</Eyebrow>
          <Text variant="h1">That post has left the room.</Text>
          <LinkButton href="/blog" label="All posts" variant="secondary" />
        </Container>
      </Page>
    );
  }

  return (
    <Page>
      <Container width="reading" style={{ paddingTop: spacing[9], paddingBottom: spacing[10] }}>
        <View style={{ gap: spacing[3], marginBottom: spacing[7] }}>
          <Row gap={2} wrap>
            <Text variant="micro" tone="muted">
              {formatDate(post.date)}
            </Text>
            <Text variant="micro" tone="muted">
              ·
            </Text>
            <Text variant="micro" tone="muted">
              {post.author}
            </Text>
            <Text variant="micro" tone="muted">
              ·
            </Text>
            <Text variant="micro" tone="muted">
              {post.readingMinutes} min read
            </Text>
          </Row>
          <Text variant="h1">{post.title}</Text>
          <Text variant="quote" tone="muted">
            {post.excerpt}
          </Text>
        </View>

        <Rule />

        <View style={{ paddingTop: spacing[6], gap: spacing[5] }}>
          {post.body.map((block, index) =>
            block.kind === 'h2' ? (
              <Text key={index} variant="h2" style={{ marginTop: spacing[2] }}>
                {block.text}
              </Text>
            ) : (
              <Text key={index} variant="body" style={{ lineHeight: 28, color: colors.text }}>
                {block.text}
              </Text>
            ),
          )}
        </View>

        <View style={{ marginTop: spacing[8] }}>
          <LinkButton href="/play" label="Play a round" iconRight="arrow-right" />
        </View>
      </Container>
    </Page>
  );
}
