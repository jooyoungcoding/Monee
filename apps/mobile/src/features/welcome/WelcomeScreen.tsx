import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';

const moneeLogo = require('../../../assets/images/monee-logo.png');
const WELCOME_DELAY_MS = 1800;

export function WelcomeScreen() {
  const router = useRouter();
  const hasNavigatedRef = useRef(false);

  const goToOnboarding = useCallback(() => {
    if (hasNavigatedRef.current) return;
    hasNavigatedRef.current = true;
    router.replace('/onboarding');
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(goToOnboarding, WELCOME_DELAY_MS);
    return () => clearTimeout(timer);
  }, [goToOnboarding]);

  return (
    <Pressable
      style={styles.root}
      onPress={goToOnboarding}
      accessibilityRole="button"
      accessibilityLabel="Continue to onboarding"
    >
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.brandBlock}>
          <Image
            source={moneeLogo}
            style={styles.logo}
            resizeMode="contain"
            accessible={false}
          />
          <Text
            style={styles.brandName}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.5}
          >
            Monee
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
