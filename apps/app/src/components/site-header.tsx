import { useEffect, useState } from 'react';
import { Link, usePathname, useRouter } from 'expo-router';
import { Platform, Pressable, View, useWindowDimensions } from 'react-native';

import { SITE } from '@trivia/content';
import {
  Avatar,
  Container,
  Icon,
  Row,
  Rule,
  Text,
  Wordmark,
  radii,
  spacing,
  useTheme,
} from '@trivia/ui';

import { useSession } from '@/lib/session';
import { LinkButton } from './link-button';
import { ThemeToggle } from './theme-toggle';

export function SiteHeader() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const mobile = width < 900;
  const pathname = usePathname();
  const router = useRouter();
  const { signedIn, player, name, signOut, suggestName } = useSession();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href));

  const nav = (
    <Row gap={1} style={{ flexDirection: mobile ? 'column' : 'row', alignItems: mobile ? 'stretch' : 'center' }}>
      {SITE.nav.map((item) => {
        const active = isActive(item.href);
        return (
          <Link key={item.href} href={item.href as never} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => ({
                paddingHorizontal: spacing[3],
                paddingVertical: mobile ? spacing[3] : spacing[2],
                borderRadius: radii.sm,
                backgroundColor: mobile ? (pressed ? colors.sunken : 'transparent') : 'transparent',
                opacity: pressed ? 0.7 : 1,
                ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {}),
              })}
            >
              <Text variant="small" tone={active ? 'primary' : 'muted'} style={{ fontWeight: active ? '600' : '400' }}>
                {item.label}
              </Text>
            </Pressable>
          </Link>
        );
      })}
    </Row>
  );

  const account = signedIn ? (
    <Link href={`/players/${encodeURIComponent(player?.name ?? name)}` as never} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Your profile, ${player?.name ?? name}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], paddingHorizontal: spacing[1] }}
      >
        <Avatar name={player?.name ?? name} size={26} />
        {!mobile ? (
          <Text variant="small" tone="muted" numberOfLines={1} style={{ maxWidth: 110 }}>
            {player?.name ?? name}
          </Text>
        ) : null}
      </Pressable>
    </Link>
  ) : (
    <Pressable onPress={() => router.push('/play')} accessibilityRole="link">
      <Text variant="small" tone="muted">
        Choose a name
      </Text>
    </Pressable>
  );

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        zIndex: 30,
      }}
    >
      <Container padded style={{ height: 60, flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
        <Link href="/" asChild>
          <Pressable accessibilityRole="link" accessibilityLabel="TriviaRoyale, home">
            <Wordmark size={17} />
          </Pressable>
        </Link>

        <View style={{ flex: 1 }} />

        {!mobile ? nav : null}
        {!mobile ? <View style={{ width: spacing[4] }} /> : null}

        <LinkButton href="/play" label="Play" size="sm" iconRight="arrow-right" />
        <ThemeToggle />

        {mobile ? (
          <Pressable
            onPress={() => setOpen((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={open ? 'Close menu' : 'Open menu'}
            accessibilityState={{ expanded: open }}
            style={{
              width: 36,
              height: 36,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radii.md,
            }}
          >
            <Icon name={open ? 'close' : 'menu'} size={17} color={colors.text} />
          </Pressable>
        ) : (
          account
        )}
      </Container>

      {mobile && open ? (
        <View
          style={{
            position: 'absolute',
            top: 59,
            left: 0,
            right: 0,
            backgroundColor: colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            padding: spacing[4],
            gap: spacing[3],
            zIndex: 40,
          }}
        >
          {nav}
          <Rule />
          <Row justify="space-between" gap={3}>
            {signedIn ? (
              <>
                <Row gap={2}>
                  <Avatar name={player?.name ?? name} size={26} />
                  <Text variant="small">{player?.name ?? name}</Text>
                </Row>
                <Pressable
                  onPress={() => {
                    void signOut().then(suggestName);
                    setOpen(false);
                  }}
                  accessibilityRole="button"
                >
                  <Text variant="small" tone="muted">
                    Sign out
                  </Text>
                </Pressable>
              </>
            ) : (
              <Pressable onPress={() => router.push('/play')} accessibilityRole="link">
                <Text variant="small" tone="muted">
                  Choose a name to play
                </Text>
              </Pressable>
            )}
          </Row>
        </View>
      ) : null}
    </View>
  );
}
