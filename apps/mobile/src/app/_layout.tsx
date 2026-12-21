import 'react-native-url-polyfill/auto';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { NativeModules } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { configureApiDevHost } from '../api/client';
import { installSecureSessionStorage } from '../api/secure-session-storage';
import { colors } from '../theme/colors';

installSecureSessionStorage();

if (__DEV__) {
  const scriptURL = (NativeModules as { SourceCode?: { scriptURL?: string } }).SourceCode?.scriptURL;
  configureApiDevHost(
    Constants.expoConfig?.hostUri ??
      Constants.expoGoConfig?.debuggerHost ??
      scriptURL ??
      Constants.linkingUri,
  );
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerTitle: 'Finzeli' }}>
          <Stack.Screen
            name="index"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.brandPrimary },
            }}
          />
          <Stack.Screen
            name="onboarding"
            options={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: colors.brandPrimary },
            }}
          />
          <Stack.Screen
            name="login"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.brandPrimary },
            }}
          />
          <Stack.Screen
            name="signup"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.brandPrimary },
            }}
          />
          <Stack.Screen
            name="balance-setup"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.brandPrimary },
            }}
          />
          <Stack.Screen
            name="manual-balance"
            options={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.brandPrimary },
            }}
          />
          <Stack.Screen
            name="home"
            options={{
              headerShown: false,
              animation: 'none',
              contentStyle: { backgroundColor: colors.brandPrimary },
            }}
          />
          <Stack.Screen
            name="profile"
            options={{
              headerShown: false,
              animation: 'none',
              contentStyle: { backgroundColor: colors.brandPrimary },
            }}
          />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
