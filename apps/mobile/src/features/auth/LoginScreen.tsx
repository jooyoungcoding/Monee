import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getErrorMessage } from '../../api/client';
import { colors } from '../../theme/colors';
import { AuthField } from './AuthField';
import { useLogin } from './useLogin';

const facebookIcon = require('../../../assets/images/icon-facebook.png');
const googleIcon = require('../../../assets/images/icon-google.png');

export function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const loginMutation = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeError =
    errorMessage ??
    (loginMutation.error ? getErrorMessage(loginMutation.error) : null);

  const clearError = () => {
    if (errorMessage) setErrorMessage(null);
    if (loginMutation.isError) loginMutation.reset();
  };

  const handleLogin = () => {
    if (loginMutation.isPending) return;

    if (!email.trim() || !password) {
      setErrorMessage('Please enter your email and password.');
      return;
    }

    setErrorMessage(null);
    loginMutation.mutate(
      {
        email: email.trim(),
        password,
      },
      {
        onSuccess: () => {
          router.replace('/home');
        },
      },
    );
  };

  const goToSignUp = () => {
    router.push('/signup');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
          <Text
            style={styles.headerTitle}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.35}
          >
            Welcome
          </Text>
        </View>

        <View style={styles.card}>
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[
              styles.cardContent,
              { paddingBottom: Math.max(insets.bottom + 24, 32) },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.form}>
              <AuthField
                label="Email"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  clearError();
                }}
                placeholder="example@example.com"
                inputProps={{
                  autoCapitalize: 'none',
                  keyboardType: 'email-address',
                  textContentType: 'emailAddress',
                  returnKeyType: 'next',
                }}
              />

              <AuthField
                label="Password"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  clearError();
                }}
                placeholder="• • • • • • • •"
                isPassword
                inputProps={{
                  textContentType: 'password',
                  returnKeyType: 'done',
                  onSubmitEditing: handleLogin,
                }}
              />

              {activeError ? (
                <Text style={styles.errorText} accessibilityLiveRegion="polite">
                  {activeError}
                </Text>
              ) : null}
            </View>

            <View style={styles.actions}>
              <Pressable
                onPress={handleLogin}
                disabled={loginMutation.isPending}
                accessibilityRole="button"
                accessibilityLabel="Log In"
                accessibilityState={{ busy: loginMutation.isPending, disabled: loginMutation.isPending }}
                style={({ pressed }) => [
                  styles.primaryButton,
                  (pressed || loginMutation.isPending) && styles.buttonPressed,
                ]}
              >
                {loginMutation.isPending ? (
                  <ActivityIndicator color={colors.brandDark} />
                ) : (
                  <Text style={styles.buttonText}>Log In</Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => {
                  Alert.alert('Forgot Password', 'Password recovery will be available once authentication is connected.');
                }}
                hitSlop={8}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.forgotButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </Pressable>

              <Pressable
                onPress={goToSignUp}
                accessibilityRole="button"
                accessibilityLabel="Sign Up"
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={styles.buttonText}>Sign Up</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  Alert.alert('Biometric Login', 'Fingerprint authentication is not configured yet.');
                }}
                hitSlop={8}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.fingerprintButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={styles.fingerprintText}>
                  Use <Text style={styles.fingerprintAccent}>Fingerprint</Text> To Access
                </Text>
              </Pressable>

              <View style={styles.socialSection}>
                <Text style={styles.socialCaption}>or sign up with</Text>
                <View style={styles.socialRow}>
                  <Pressable
                    onPress={() => {
                      Alert.alert('Facebook Sign In', 'Social sign-in is not connected yet.');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Continue with Facebook"
                    style={({ pressed }) => [
                      styles.socialButton,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <Image source={facebookIcon} style={styles.socialIcon} resizeMode="contain" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      Alert.alert('Google Sign In', 'Social sign-in is not connected yet.');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Continue with Google"
                    style={({ pressed }) => [
                      styles.socialButton,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <Image source={googleIcon} style={styles.socialIcon} resizeMode="contain" />
                  </Pressable>
                </View>
              </View>

              <View style={styles.bottomPrompt}>
                <Text style={styles.bottomPromptText}>Don&apos;t have an account? </Text>
                <Pressable
                  onPress={goToSignUp}
                  hitSlop={8}
                  accessibilityRole="link"
                  style={({ pressed }) => [pressed && styles.buttonPressed]}
                >
                  <Text style={styles.bottomPromptLink}>Sign Up</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.brandPrimary,
  },
  flex: {
    flex: 1,
  },
  header: {
    minHeight: 152,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  headerTitle: {
    color: colors.brandDark,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '700',
    includeFontPadding: false,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 60,
    borderTopRightRadius: 60,
    overflow: 'hidden',
  },
  cardContent: {
    flexGrow: 1,
    paddingHorizontal: 32,
    paddingTop: 52,
  },
  form: {
    gap: 20,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  actions: {
    alignItems: 'center',
    marginTop: 44,
  },
  primaryButton: {
    width: 208,
    height: 45,
    borderRadius: 23,
    backgroundColor: colors.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButton: {
    width: 208,
    height: 45,
    borderRadius: 23,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
  },
  buttonText: {
    color: colors.brandDark,
    fontSize: 20,
    fontWeight: '700',
    includeFontPadding: false,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  forgotButton: {
    marginTop: 14,
    paddingVertical: 4,
  },
  forgotText: {
    color: colors.brandDark,
    fontSize: 14,
    fontWeight: '700',
  },
  fingerprintButton: {
    marginTop: 22,
    paddingVertical: 4,
  },
  fingerprintText: {
    color: colors.brandDark,
    fontSize: 14,
    fontWeight: '600',
  },
  fingerprintAccent: {
    color: colors.accentBlue,
    fontWeight: '700',
  },
  socialSection: {
    alignItems: 'center',
    marginTop: 22,
    gap: 12,
  },
  socialCaption: {
    color: colors.textMuted,
    fontSize: 12,
  },
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  socialButton: {
    padding: 4,
  },
  socialIcon: {
    width: 34,
    height: 34,
  },
  bottomPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  bottomPromptText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  bottomPromptLink: {
    color: colors.linkBlue,
    fontSize: 13,
    fontWeight: '500',
  },
});
