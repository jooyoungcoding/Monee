import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Check, ChevronDown, X } from 'lucide-react-native';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getErrorMessage } from '../../api/client';
import { colors } from '../../theme/colors';
import {
  convertFormattedBalanceCurrency,
  CURRENCY_OPTIONS,
  type CurrencyCode,
  type CurrencyOption,
  DEFAULT_CURRENCY_CODE,
  formatBalanceInput,
  formatMoneyWithCurrency,
  getCurrencyOption,
  normalizeFormattedBalanceOnBlur,
  parseFormattedBalance,
} from './balance-format';
import { useCreateBankAccount } from './useCreateBankAccount';

function getAmountFontSize(length: number): number {
  if (length > 15) return 22;
  if (length > 11) return 26;
  return 32;
}

export function ManualBalanceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const createBankAccountMutation = useCreateBankAccount();

  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>(
    DEFAULT_CURRENCY_CODE,
  );
  const [amountText, setAmountText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isSubmitting = createBankAccountMutation.isPending;

  const activeError =
    errorMessage ??
    (createBankAccountMutation.error
      ? getErrorMessage(createBankAccountMutation.error)
      : null);

  const clearError = () => {
    if (errorMessage) setErrorMessage(null);
    if (createBankAccountMutation.isError) createBankAccountMutation.reset();
  };

  const selectedCurrency = useMemo(
    () => getCurrencyOption(currencyCode),
    [currencyCode],
  );

  const parsedAmount = useMemo(
    () => parseFormattedBalance(amountText),
    [amountText],
  );

  const amountFontSize = getAmountFontSize(amountText.length);

  const handleBack = () => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/balance-setup');
    }
  };

  const handleAmountChange = (rawText: string) => {
    clearError();
    setAmountText(formatBalanceInput(rawText, selectedCurrency));
  };

  const handleAmountBlur = () => {
    setIsFocused(false);
    setAmountText((prev) =>
      normalizeFormattedBalanceOnBlur(prev, selectedCurrency),
    );
  };

  const handleClearAmount = () => {
    if (isSubmitting) return;
    setAmountText('');
    clearError();
    inputRef.current?.focus();
  };

  const handleOpenCurrencyPicker = () => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    setPickerOpen(true);
  };

  const handleSelectCurrency = (option: CurrencyOption) => {
    setCurrencyCode(option.code);
    setAmountText((prev) => convertFormattedBalanceCurrency(prev, option));
    clearError();
    setPickerOpen(false);
  };

  const handleContinue = () => {
    if (isSubmitting) return;

    Keyboard.dismiss();
    if (parsedAmount === null) {
      setErrorMessage('Please enter your current balance.');
      return;
    }

    clearError();
    createBankAccountMutation.mutate(
      {
        initialBalance: parsedAmount,
        currency: selectedCurrency.code,
      },
      {
        onSuccess: () => {
          router.replace('/home');
        },
      },
    );
  };

  const handleSkip = () => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    router.replace('/home');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <View style={styles.headerTopRow}>
            <Pressable
              onPress={handleBack}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Back to balance setup methods"
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.pressed,
              ]}
            >
              <ArrowLeft size={20} color={colors.brandDarkest} strokeWidth={2.2} />
            </Pressable>

            <Text style={styles.headerTitle} accessibilityRole="header">
              Enter Balance
            </Text>

            <View style={styles.headerSpacer} />
          </View>

          <Text style={styles.headerSubtitle}>
            Enter your starting balance and choose your currency
          </Text>
        </View>

        <View style={styles.sheet}>
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom + 24, 32) },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.formSection}>
              {/* Currency Selector */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Currency</Text>
                <Pressable
                  onPress={handleOpenCurrencyPicker}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityLabel={`Currency: ${selectedCurrency.code}, ${selectedCurrency.name}`}
                  accessibilityHint="Opens currency picker"
                  accessibilityState={{ disabled: isSubmitting }}
                  style={({ pressed }) => [
                    styles.currencyCard,
                    (pressed || isSubmitting) && styles.pressed,
                  ]}
                >
                  <View style={styles.currencySymbolBadge}>
                    <Text style={styles.currencySymbolBadgeText}>
                      {selectedCurrency.symbol}
                    </Text>
                  </View>

                  <View style={styles.currencyMeta}>
                    <Text style={styles.currencyCodeText}>
                      {selectedCurrency.code}
                    </Text>
                    <Text style={styles.currencyNameText} numberOfLines={1}>
                      {selectedCurrency.name}
                    </Text>
                  </View>

                  <View style={styles.currencyChangePill}>
                    <Text style={styles.currencyChangeText}>Change</Text>
                    <ChevronDown
                      size={16}
                      color={colors.brandDarkest}
                      strokeWidth={2.2}
                    />
                  </View>
                </Pressable>
              </View>

              {/* Balance Input */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Current Balance</Text>

                <Pressable
                  onPress={() => {
                    if (!isSubmitting) inputRef.current?.focus();
                  }}
                  accessible={false}
                  style={[
                    styles.amountCard,
                    isFocused && styles.amountCardFocused,
                    activeError ? styles.amountCardError : null,
                  ]}
                >
                  <View style={styles.amountInputRow}>
                    {selectedCurrency.symbolPosition === 'prefix' ? (
                      <Text
                        style={[
                          styles.inlineCurrencySymbol,
                          { fontSize: amountFontSize },
                        ]}
                      >
                        {selectedCurrency.symbol}
                      </Text>
                    ) : null}

                    <TextInput
                      ref={inputRef}
                      value={amountText}
                      onChangeText={handleAmountChange}
                      onFocus={() => setIsFocused(true)}
                      onBlur={handleAmountBlur}
                      placeholder={selectedCurrency.placeholder}
                      placeholderTextColor={colors.placeholder}
                      keyboardType={
                        selectedCurrency.decimals > 0
                          ? 'decimal-pad'
                          : 'number-pad'
                      }
                      returnKeyType="done"
                      onSubmitEditing={handleContinue}
                      editable={!isSubmitting}
                      autoCorrect={false}
                      maxLength={22}
                      accessibilityLabel={`Current Balance in ${selectedCurrency.code}`}
                      style={[
                        styles.amountInput,
                        { fontSize: amountFontSize },
                      ]}
                    />

                    {selectedCurrency.symbolPosition === 'suffix' ? (
                      <Text
                        style={[
                          styles.inlineCurrencySymbol,
                          { fontSize: amountFontSize },
                        ]}
                      >
                        {selectedCurrency.symbol}
                      </Text>
                    ) : null}

                    {amountText.length > 0 ? (
                      <Pressable
                        onPress={handleClearAmount}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel="Clear balance amount"
                        style={({ pressed }) => [
                          styles.clearButton,
                          pressed && styles.pressed,
                        ]}
                      >
                        <X
                          size={15}
                          color={colors.brandDarkest}
                          strokeWidth={2.4}
                        />
                      </Pressable>
                    ) : null}
                  </View>

                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>
                      {parsedAmount !== null
                        ? 'Formatted balance'
                        : selectedCurrency.decimals > 0
                          ? 'Supports up to 2 decimal places'
                          : 'Whole numbers only (no decimals)'}
                    </Text>
                    {parsedAmount !== null ? (
                      <Text style={styles.previewValue} numberOfLines={1}>
                        {formatMoneyWithCurrency(parsedAmount, selectedCurrency)}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>

                {activeError ? (
                  <Text
                    style={styles.errorText}
                    accessibilityLiveRegion="polite"
                  >
                    {activeError}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.footer}>
              <Pressable
                onPress={handleContinue}
                disabled={isSubmitting}
                accessibilityRole="button"
                accessibilityLabel="Continue"
                accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
                style={({ pressed }) => [
                  styles.continueButton,
                  (pressed || isSubmitting) && styles.pressed,
                ]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={colors.brandDarkest} />
                ) : (
                  <Text style={styles.continueText}>Continue</Text>
                )}
              </Pressable>

              <Pressable
                onPress={handleSkip}
                disabled={isSubmitting}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Skip for now"
                accessibilityState={{ disabled: isSubmitting }}
                style={({ pressed }) => [
                  styles.skipButton,
                  (pressed || isSubmitting) && styles.pressed,
                ]}
              >
                <Text style={styles.skipText}>Skip for now</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {/* Currency Picker Bottom Sheet Modal */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setPickerOpen(false)}
            accessibilityLabel="Close currency picker"
          />

          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom + 16, 24) },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} accessibilityRole="header">
                Select Currency
              </Text>
              <Pressable
                onPress={() => setPickerOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close currency picker"
                style={({ pressed }) => [
                  styles.modalCloseButton,
                  pressed && styles.pressed,
                ]}
              >
                <X size={18} color={colors.brandDarkest} strokeWidth={2.2} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.currencyListScroll}
              contentContainerStyle={styles.currencyListContent}
              showsVerticalScrollIndicator={false}
            >
              {CURRENCY_OPTIONS.map((option) => {
                const isSelected = option.code === selectedCurrency.code;
                return (
                  <Pressable
                    key={option.code}
                    onPress={() => handleSelectCurrency(option)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${option.code}, ${option.name} (${option.symbol})`}
                    style={({ pressed }) => [
                      styles.currencyOptionRow,
                      isSelected && styles.currencyOptionRowSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.optionSymbolBadge,
                        isSelected && styles.optionSymbolBadgeSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionSymbolText,
                          isSelected && styles.optionSymbolTextSelected,
                        ]}
                      >
                        {option.symbol}
                      </Text>
                    </View>

                    <View style={styles.optionTextWrap}>
                      <Text style={styles.optionCodeText}>{option.code}</Text>
                      <Text style={styles.optionNameText}>{option.name}</Text>
                    </View>

                    <View
                      style={[
                        styles.radioCircle,
                        isSelected && styles.radioCircleSelected,
                      ]}
                    >
                      {isSelected ? (
                        <Check
                          size={14}
                          color={colors.white}
                          strokeWidth={2.6}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 24,
    paddingBottom: 26,
    gap: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerSpacer: {
    width: 38,
    height: 38,
  },
  headerTitle: {
    flex: 1,
    color: colors.brandDarkest,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  headerSubtitle: {
    color: colors.brandDark,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 56,
    borderTopRightRadius: 56,
    overflow: 'hidden',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 34,
    gap: 28,
  },
  formSection: {
    gap: 22,
  },
  fieldGroup: {
    gap: 10,
  },
  fieldLabel: {
    color: colors.brandDark,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    marginLeft: 6,
  },
  currencyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
  },
  currencySymbolBadge: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  currencySymbolBadgeText: {
    color: colors.brandDarkest,
    fontSize: 18,
    fontWeight: '700',
  },
  currencyMeta: {
    flex: 1,
    gap: 2,
  },
  currencyCodeText: {
    color: colors.brandDarkest,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
  },
  currencyNameText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  currencyChangePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  currencyChangeText: {
    color: colors.brandDarkest,
    fontSize: 13,
    fontWeight: '600',
  },
  amountCard: {
    backgroundColor: colors.surfaceTint,
    borderRadius: 26,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 12,
  },
  amountCardFocused: {
    borderColor: colors.brandPrimary,
  },
  amountCardError: {
    borderColor: colors.error,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
  },
  inlineCurrencySymbol: {
    color: colors.brandDark,
    fontWeight: '700',
    includeFontPadding: false,
  },
  amountInput: {
    flex: 1,
    color: colors.brandDarkest,
    fontWeight: '700',
    paddingVertical: 0,
    includeFontPadding: false,
  },
  clearButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceLight,
    paddingTop: 10,
    gap: 10,
  },
  previewLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  previewValue: {
    flexShrink: 1,
    color: colors.brandDarkest,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    marginLeft: 6,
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
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(14, 62, 62, 0.35)',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 20,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
  },
  modalTitle: {
    color: colors.brandDarkest,
    fontSize: 18,
    fontWeight: '700',
  },
  modalCloseButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  currencyListScroll: {
    flexGrow: 0,
  },
  currencyListContent: {
    gap: 10,
    paddingVertical: 4,
  },
  currencyOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  currencyOptionRowSelected: {
    backgroundColor: colors.brandPrimary,
  },
  optionSymbolBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionSymbolBadgeSelected: {
    backgroundColor: colors.brandDarkest,
  },
  optionSymbolText: {
    color: colors.brandDarkest,
    fontSize: 16,
    fontWeight: '700',
  },
  optionSymbolTextSelected: {
    color: colors.white,
  },
  optionTextWrap: {
    flex: 1,
    gap: 2,
  },
  optionCodeText: {
    color: colors.brandDarkest,
    fontSize: 15,
    fontWeight: '700',
  },
  optionNameText: {
    color: colors.brandDark,
    fontSize: 12,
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
});
