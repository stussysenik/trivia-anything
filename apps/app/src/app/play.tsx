import { View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Screen, useTheme } from '@trivia/ui';

import { SiteHeader } from '@/components/site-header';
import { ChatPanel } from '@/components/game/chat-panel';
import { Composer } from '@/components/game/composer';
import { GameBar } from '@/components/game/game-bar';
import { GameStage } from '@/components/game/stage';
import { PlayerRail, PresenceStrip } from '@/components/game/player-rail';
import { JoinBar } from '@/components/join-card';
import { useSession } from '@/lib/session';

export default function PlayScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { signedIn } = useSession();
  const desktop = width >= 1024;

  return (
    <Screen>
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <SiteHeader />
        <View
          nativeID="main"
          style={{ flex: 1, flexDirection: desktop ? 'row' : 'column', minHeight: 0 }}
        >
          <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
            <GameBar />
            {!desktop ? <PresenceStrip /> : null}
            <GameStage />
            <View style={{ flex: 1, minHeight: 120, borderTopWidth: 1, borderTopColor: colors.border }}>
              <ChatPanel />
            </View>
            {signedIn ? (
              <Composer />
            ) : (
              <JoinBar />
            )}
          </View>

          {desktop ? <PlayerRail /> : null}
        </View>
      </SafeAreaView>
    </Screen>
  );
}
