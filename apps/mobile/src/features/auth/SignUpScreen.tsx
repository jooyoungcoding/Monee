import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { DatePickerField } from '../../components/DatePickerField';
import { colors } from '../../theme/colors';
import { AuthField } from './AuthField';
import { useRegister } from './useRegister';

export function SignUpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const today = useMemo(() => new Date(), []);
  const registerMutation = useRegister();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeError =
    errorMessage ??
    (registerMutation.error ? getErrorMessage(registerMutation.error) : null);

  const clearError = () => {
    if (errorMessage) setErrorMessage(null);
    if (registerMutation.isError) registerMutation.reset();
  };

  const handleSignUp = () => {
    if (registerMutation.isPending) return;

    if (
      !fullName.trim() ||
      !email.trim() ||
      !mobileNumber.trim() ||
      !dateOfBirth ||
      !password ||
      !confirmPassword
    ) {
      setErrorMessage('Please fill in all required fields.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setErrorMessage(null);
    registerMutation.mutate(
      {
        fullName: fullName.trim(),
        email: email.trim(),
        mobileNumber: mobileNumber.trim(),
        dateOfBirth,
        password,
        confirmPassword,
      },
      {
        onSuccess: () => {
          router.replace('/balance-setup');
        },
      },
    );
  };

  const goToLogin = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/login');
    }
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
            Create Account
          </Text>
        </View>

        <View style={styles.card}>
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[
              styles.cardContent,
              { paddingBottom: Math.max(insets.bottom + 20, 28) },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.form}>
              <AuthField
                label="Full Name"
                value={fullName}
                onChangeText={(value) => {
                  setFullName(value);
                  clearError();
                }}
                placeholder="John Doe"
                inputProps={{
                  autoCapitalize: 'words',
                  textContentType: 'name',
                  returnKeyType: 'next',
                }}
              />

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
                label="Mobile Number"
                value={mobileNumber}
                onChangeText={(value) => {
                  setMobileNumber(value);
                  clearError();
                }}
                placeholder="+ 123 456 789"
                inputProps={{
                  keyboardType: 'phone-pad',
                  textContentType: 'telephoneNumber',
                  returnKeyType: 'next',
                }}
              />

              <DatePickerField
                label="Date Of Birth"
                value={dateOfBirth}
                onChange={(value) => {
                  setDateOfBirth(value);
                  clearError();
                }}
                placeholder="DD / MM / YYYY"
                maxDate={today}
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
                  textContentType: 'newPassword',
                  returnKeyType: 'next',
                }}
              />

              <AuthField
                label="Confirm Password"
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  clearError();
                }}
                placeholder="• • • • • • • •"
                isPassword
                inputProps={{
                  textContentType: 'newPassword',
                  returnKeyType: 'done',
                  onSubmitEditing: handleSignUp,
                }}
              />

              {activeError ? (
                <Text style={styles.errorText} accessibilityLiveRegion="polite">
                  {activeError}
                </Text>
              ) : null}
            </View>

            <View style={styles.footer}>
              <Text style={styles.termsText}>
                By continuing, you agree to{'\n'}
                <Text style={styles.termsBold}>Terms of Use</Text> and{' '}
                <Text style={styles.termsBold}>Privacy Policy.</Text>
              </Text>

              <Pressable
                onPress={handleSignUp}
                disabled={registerMutation.isPending}
                accessibilityRole="button"
                accessibilityLabel="Sign Up"
                accessibilityState={{ busy: registerMutation.isPending, disabled: registerMutation.isPending }}
                style={({ pressed }) => [
                  styles.primaryButton,
                  (pressed || registerMutation.isPending) && styles.buttonPressed,
                ]}
              >
                {registerMutation.isPending ? (
                  <ActivityIndicator color={colors.brandDark} />
                ) : (
                  <Text style={styles.buttonText}>Sign Up</Text>
                )}
              </Pressable>

              <View style={styles.bottomPrompt}>
                <Text style={styles.bottomPromptText}>Already have an account? </Text>
                <Pressable
                  onPress={goToLogin}
                  hitSlop={8}
                  accessibilityRole="link"
                  style={({ pressed }) => [pressed && styles.buttonPressed]}
                >
                  <Text style={styles.bottomPromptLink}>Log In</Text>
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
    paddingTop: 28,
  },
  form: {
    gap: 14,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 2,
  },
  footer: {
    alignItems: 'center',
    marginTop: 22,
    gap: 14,
  },
  termsText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  termsBold: {
    color: colors.brandDark,
    fontWeight: '700',
  },
  primaryButton: {
    width: 208,
    height: 45,
    borderRadius: 23,
    backgroundColor: colors.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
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
  bottomPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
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
