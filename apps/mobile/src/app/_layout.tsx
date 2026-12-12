import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerTitle: 'Monee' }}>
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
            name="home"
            options={{
              headerTitle: 'Personal Finance',
            }}
          />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
