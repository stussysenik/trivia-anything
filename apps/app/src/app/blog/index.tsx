import { Link } from 'expo-router';
import { Pressable, View, useWindowDimensions } from 'react-native';

import { BLOG_POSTS } from '@trivia/content';
import { Card, Container, Eyebrow, Icon, Row, Text, spacing, useTheme } from '@trivia/ui';
import { formatDate } from '@trivia/game';

import { Page } from '@/components/page';

export default function BlogScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const mobile = width < 768;

  return (
    <Page>
      <Container width="narrow" style={{ paddingTop: spacing[9], paddingBottom: spacing[10] }}>
        <View style={{ gap: spacing[3], marginBottom: spacing[8] }}>
          <Eyebrow>Blog</Eyebrow>
          <Text variant="h1">Notes from the room.</Text>
          <Text variant="body" tone="muted" style={{ maxWidth: 560 }}>
            Short posts about the rules, the design and the numbers behind the game.
          </Text>
        </View>

        <View style={{ gap: spacing[4] }}>
          {BLOG_POSTS.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}` as never} asChild>
              <Pressable
                accessibilityRole="link"
                style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
              >
                <Card pad={6} style={{ gap: spacing[3] }}>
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
                      {post.readingMinutes} min
                    </Text>
                  </Row>
                  <Text variant={mobile ? 'h2' : 'h1'}>{post.title}</Text>
                  <Text variant="body" tone="muted">
                    {post.excerpt}
                  </Text>
                  <Row gap={2}>
                    <Text variant="small" tone="primary">
                      Read
                    </Text>
                    <Icon name="arrow-right" size={14} color={colors.primary} />
                  </Row>
                </Card>
              </Pressable>
            </Link>
          ))}
        </View>
      </Container>
    </Page>
  );
}
