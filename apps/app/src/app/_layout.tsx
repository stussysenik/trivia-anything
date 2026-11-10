import * as SplashScreen from 'expo-splash-screen';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider, useTheme } from '@trivia/ui';

import { RoomToast } from '@/components/room-toast';
import { RoomProvider } from '@/lib/room';
import { SessionProvider } from '@/lib/session';
import { themeStorage } from '@/lib/storage';

void SplashScreen.preventAutoHideAsync();

function ThemedApp() {
  const { scheme, colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade',
        }}
      />
      <RoomToast />
    </View>
  );
}

export default function RootLayout() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider storage={themeStorage}>
        <SessionProvider>
          <RoomProvider>
            <ThemedApp />
          </RoomProvider>
        </SessionProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
