import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/auth.store';
import { colors } from '../../theme/colors';
import type { SessionRestoreStatus } from '../auth/auth.type';

const finzeliLogo = require('../../../assets/images/finzeli-logo.png');
const WELCOME_DELAY_MS = 1800;

export function WelcomeScreen() {
  const router = useRouter();
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const hasNavigatedRef = useRef(false);
  const restoreStatusRef = useRef<SessionRestoreStatus | null>(null);
  const delayElapsedRef = useRef(false);

  const navigateForStatus = useCallback(
    (status: SessionRestoreStatus) => {
      if (hasNavigatedRef.current) return;
      hasNavigatedRef.current = true;
      if (status === 'authenticated') {
        router.replace('/home');
      } else if (status === 'expired') {
        router.replace('/login');
      } else {
        router.replace('/onboarding');
      }
    },
    [router],
  );

  const handlePress = useCallback(() => {
    delayElapsedRef.current = true;
    if (restoreStatusRef.current) {
      navigateForStatus(restoreStatusRef.current);
    }
  }, [navigateForStatus]);

  useEffect(() => {
    let active = true;

    const timer = setTimeout(() => {
      delayElapsedRef.current = true;
      if (active && restoreStatusRef.current) {
        navigateForStatus(restoreStatusRef.current);
      }
    }, WELCOME_DELAY_MS);

    void restoreSession().then((status) => {
      restoreStatusRef.current = status;
      if (active && delayElapsedRef.current) {
        navigateForStatus(status);
      }
    });

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [navigateForStatus, restoreSession]);

  return (
    <Pressable
      style={styles.root}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel="Continue"
    >
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.brandBlock}>
          <Image
            source={finzeliLogo}
            style={styles.logo}
            resizeMode="contain"
            accessible={false}
          />
          <Text
            style={styles.brandName}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.5}
          >
            Finzeli
          </Text>
        </View>
      </SafeAreaView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.brandPrimary,
  },
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 114,
    height: 120,
  },
  brandName: {
    color: colors.white,
    fontSize: 52,
    lineHeight: 60,
    fontWeight: '700',
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
});
