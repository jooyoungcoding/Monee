import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Check,
  FileUp,
  PencilLine,
  ScanLine,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';

export type BalanceSetupMethod = 'scan' | 'import' | 'manual';

interface MethodOption {
  readonly key: BalanceSetupMethod;
  readonly title: string;
  readonly description: string;
  readonly recommended?: boolean;
  readonly Icon: typeof ScanLine;
}

const METHOD_OPTIONS: readonly MethodOption[] = [
  {
    key: 'scan',
    title: 'Scan balance',
    description: 'Scan a screenshot of your bank balance',
    recommended: true,
    Icon: ScanLine,
  },
  {
    key: 'import',
    title: 'Import bank statement',
    description: 'Import a PDF or CSV statement',
    Icon: FileUp,
  },
  {
    key: 'manual',
    title: 'Enter manually',
    description: 'Enter your current balance',
    Icon: PencilLine,
  },
];

export function BalanceSetupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedMethod, setSelectedMethod] = useState<BalanceSetupMethod>('scan');

  const handleContinue = () => {
    if (selectedMethod === 'manual') {
      router.push('/manual-balance');
      return;
    }

    // UI only for now; future method-specific flows will branch on selectedMethod.
    router.replace('/home');
  };

  const handleSkip = () => {
    router.replace('/home');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <View style={[styles.header, { paddingTop: insets.top + 24 }]}>
        <Text style={styles.headerTitle} accessibilityRole="header">
          Add Your Balance
        </Text>
        <Text style={styles.headerSubtitle}>
          Choose how you want to set up your starting balance
        </Text>
      </View>

      <View style={styles.sheet}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, 32) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.optionsList} accessibilityRole="radiogroup">
            {METHOD_OPTIONS.map(({ key, title, description, recommended, Icon }) => {
              const isSelected = key === selectedMethod;
              return (
                <Pressable
                  key={key}
                  onPress={() => setSelectedMethod(key)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  accessibilityLabel={
                    recommended ? `${title}, Recommended. ${description}` : `${title}. ${description}`
                  }
                  style={({ pressed }) => [
                    styles.optionCard,
                    isSelected && styles.optionCardSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.iconBadge,
                      isSelected && styles.iconBadgeSelected,
                    ]}
                  >
                    <Icon
                      size={24}
                      color={isSelected ? colors.white : colors.brandDarkest}
                      strokeWidth={1.9}
                    />
                  </View>

                  <View style={styles.optionBody}>
                    <View style={styles.titleRow}>
                      <Text
                        style={[
                          styles.optionTitle,
                          isSelected && styles.optionTitleSelected,
                        ]}
                      >
                        {title}
                      </Text>
                      {recommended ? (
                        <View
                          style={[
                            styles.recommendedBadge,
                            isSelected && styles.recommendedBadgeSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.recommendedText,
                              isSelected && styles.recommendedTextSelected,
                            ]}
                          >
                            Recommended
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.optionDescription,
                        isSelected && styles.optionDescriptionSelected,
                      ]}
                    >
                      {description}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.radioCircle,
                      isSelected && styles.radioCircleSelected,
                    ]}
                  >
                    {isSelected ? (
                      <Check size={14} color={colors.white} strokeWidth={2.6} />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={handleContinue}
              accessibilityRole="button"
              accessibilityLabel="Continue"
              style={({ pressed }) => [
                styles.continueButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.continueText}>Continue</Text>
            </Pressable>

            <Pressable
              onPress={handleSkip}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Skip for now"
              style={({ pressed }) => [styles.skipButton, pressed && styles.pressed]}
            >
              <Text style={styles.skipText}>Skip for now</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.brandPrimary,
  },
  header: {
    paddingHorizontal: 28,
    paddingBottom: 28,
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    color: colors.brandDarkest,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  headerSubtitle: {
    color: colors.brandDark,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 56,
    borderTopRightRadius: 56,
    overflow: 'hidden',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 36,
    gap: 28,
  },
  optionsList: {
    gap: 16,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 14,
  },
  optionCardSelected: {
    backgroundColor: colors.brandPrimary,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBadgeSelected: {
    backgroundColor: colors.brandDarkest,
  },
  optionBody: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionTitle: {
    color: colors.brandDarkest,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  optionTitleSelected: {
    color: colors.brandDarkest,
  },
  recommendedBadge: {
    backgroundColor: colors.brandPrimary,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  recommendedBadgeSelected: {
    backgroundColor: colors.brandDarkest,
  },
  recommendedText: {
    color: colors.brandDarkest,
    fontSize: 11,
    fontWeight: '700',
  },
  recommendedTextSelected: {
    color: colors.white,
  },
  optionDescription: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  optionDescriptionSelected: {
    color: colors.brandDarkest,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleSelected: {
    backgroundColor: colors.brandDarkest,
  },
  footer: {
    alignItems: 'center',
    gap: 14,
  },
  continueButton: {
    width: '100%',
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueText: {
    color: colors.brandDarkest,
    fontSize: 17,
    fontWeight: '700',
  },
  skipButton: {
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  skipText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
  },
});
