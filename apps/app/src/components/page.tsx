import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Screen } from '@trivia/ui';

import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/** Standard page: header, scrollable main, footer pinned to the bottom. */
export function Page({ children, footer = true }: { children: ReactNode; footer?: boolean }) {
  return (
    <Screen>
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <SiteHeader />
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          <View nativeID="main" style={{ flex: 1 }}>
            {children}
          </View>
          {footer ? <SiteFooter /> : null}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}
