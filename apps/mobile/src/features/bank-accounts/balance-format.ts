export type CurrencyCode =
  | 'USD'
  | 'VND'
  | 'EUR'
  | 'GBP'
  | 'KRW'
  | 'JPY'
  | 'SGD'
  | 'AUD';

export interface CurrencyOption {
  readonly code: CurrencyCode;
  readonly name: string;
  readonly symbol: string;
  readonly symbolPosition: 'prefix' | 'suffix';
  readonly decimals: 0 | 2;
  readonly placeholder: string;
}

export const MAX_BALANCE_INTEGER_DIGITS = 13;

export const CURRENCY_OPTIONS: readonly CurrencyOption[] = [
  {
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    symbolPosition: 'prefix',
    decimals: 2,
    placeholder: '0.00',
  },
  {
    code: 'VND',
    name: 'Vietnamese Dong',
    symbol: '₫',
    symbolPosition: 'suffix',
    decimals: 0,
    placeholder: '0',
  },
  {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    symbolPosition: 'prefix',
    decimals: 2,
    placeholder: '0.00',
  },
  {
    code: 'GBP',
    name: 'British Pound',
    symbol: '£',
    symbolPosition: 'prefix',
    decimals: 2,
    placeholder: '0.00',
  },
  {
    code: 'KRW',
    name: 'South Korean Won',
    symbol: '₩',
    symbolPosition: 'prefix',
    decimals: 0,
    placeholder: '0',
  },
  {
    code: 'JPY',
    name: 'Japanese Yen',
    symbol: '¥',
    symbolPosition: 'prefix',
    decimals: 0,
    placeholder: '0',
  },
  {
    code: 'SGD',
    name: 'Singapore Dollar',
    symbol: 'S$',
    symbolPosition: 'prefix',
    decimals: 2,
    placeholder: '0.00',
  },
  {
    code: 'AUD',
    name: 'Australian Dollar',
    symbol: 'A$',
    symbolPosition: 'prefix',
    decimals: 2,
    placeholder: '0.00',
  },
];

export const DEFAULT_CURRENCY_CODE: CurrencyCode = 'USD';

export function getCurrencyOption(code: CurrencyCode): CurrencyOption {
  return (
    CURRENCY_OPTIONS.find((item) => item.code === code) ?? CURRENCY_OPTIONS[0]
  );
}

export function addThousandsSeparators(integerDigits: string): string {
  return integerDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Formats user text input on every keystroke with thousand separators and
 * currency-specific decimal constraints while preserving in-progress typing
 * states like trailing "." or trailing decimal zeros ("1,234.50").
 */
export function formatBalanceInput(
  rawInput: string,
  currency: CurrencyOption,
): string {
  if (!rawInput) return '';

  // Support locale decimal keyboards where tapping "," at the end inserts a comma
  // instead of a period, without misinterpreting existing thousands commas on backspace.
  const working =
    currency.decimals > 0 && !rawInput.includes('.') && rawInput.endsWith(',')
      ? `${rawInput.slice(0, -1)}.`
      : rawInput;

  const withoutCommas = working.replace(/[,\s]/g, '');

  let rawInt = '';
  let rawFrac = '';
  let hasDot = false;

  for (const ch of withoutCommas) {
    if (ch >= '0' && ch <= '9') {
      if (hasDot) {
        rawFrac += ch;
      } else {
        rawInt += ch;
      }
    } else if (ch === '.' && currency.decimals > 0 && !hasDot) {
      hasDot = true;
    }
  }

  if (!hasDot && rawInt === '') {
    return '';
  }

  const normalizedInt =
    rawInt === '' ? '0' : rawInt.replace(/^0+/, '') || '0';
  const clampedInt = normalizedInt.slice(0, MAX_BALANCE_INTEGER_DIGITS);
  const groupedInt = addThousandsSeparators(clampedInt);

  if (!hasDot || currency.decimals === 0) {
    return groupedInt;
  }

  const clampedFrac = rawFrac.slice(0, currency.decimals);
  return `${groupedInt}.${clampedFrac}`;
}

/**
 * Adapts an already-formatted balance string when switching to another currency,
 * safely dropping fractional digits when moving to a 0-decimal currency (e.g. VND).
 */
export function convertFormattedBalanceCurrency(
  formattedValue: string,
  nextCurrency: CurrencyOption,
): string {
  if (!formattedValue.trim()) return '';

  if (nextCurrency.decimals === 0) {
    const [integerPart = ''] = formattedValue.split('.');
    return formatBalanceInput(integerPart, nextCurrency);
  }

  return formatBalanceInput(formattedValue, nextCurrency);
}

/**
 * Tidies trailing dots or partial decimals once the user finishes editing.
 */
export function normalizeFormattedBalanceOnBlur(
  formattedValue: string,
  currency: CurrencyOption,
): string {
  const formatted = formatBalanceInput(formattedValue, currency);
  if (!formatted) return '';

  if (formatted.endsWith('.')) {
    return formatted.slice(0, -1);
  }

  if (currency.decimals > 0 && formatted.includes('.')) {
    const [intPart, fracPart = ''] = formatted.split('.');
    return `${intPart}.${fracPart.padEnd(currency.decimals, '0')}`;
  }

  return formatted;
}

export function parseFormattedBalance(formattedValue: string): number | null {
  const cleaned = formattedValue.replace(/,/g, '').trim();
  if (!cleaned || !/^\d+(\.\d*)?$/.test(cleaned)) {
    return null;
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

export function formatMoneyWithCurrency(
  amount: number,
  currency: CurrencyOption,
): string {
  const safeAmount = Math.max(0, amount);
  const fixed = safeAmount.toFixed(currency.decimals);
  const [intPart, fracPart] = fixed.split('.');
  const groupedInt = addThousandsSeparators(intPart);
  const formattedNumber =
    currency.decimals > 0 && fracPart !== undefined
      ? `${groupedInt}.${fracPart}`
      : groupedInt;

  return currency.symbolPosition === 'prefix'
    ? `${currency.symbol}${formattedNumber}`
    : `${formattedNumber} ${currency.symbol}`;
}

export function formatBalanceByCurrencyCode(
  amount: number,
  currencyCode: string,
): string {
  const normalizedCode = currencyCode.trim().toUpperCase();
  const sign = amount < 0 ? '-' : '';
  const absAmount = Math.abs(amount);
  const matchedOption = CURRENCY_OPTIONS.find(
    (item) => item.code === normalizedCode,
  );

  if (matchedOption) {
    return `${sign}${formatMoneyWithCurrency(absAmount, matchedOption)}`;
  }

  const [intPart, fracPart = '00'] = absAmount.toFixed(2).split('.');
  const groupedInt = addThousandsSeparators(intPart);
  return normalizedCode
    ? `${sign}${groupedInt}.${fracPart} ${normalizedCode}`
    : `${sign}${groupedInt}.${fracPart}`;
}

export interface SummarizableAccount {
  readonly currency: string;
  readonly currentBalance: number;
  readonly isDefault: boolean;
  readonly isArchived: boolean;
}

export interface PrimaryBalanceSummary {
  readonly amount: number;
  readonly currency: string;
}

/**
 * Computes the primary balance to display on Home from active bank accounts:
 * picks the active default account's currency (or first active account's currency)
 * and sums all active accounts in that currency.
 */
export function summarizePrimaryBalance(
  accounts: readonly SummarizableAccount[] | undefined | null,
): PrimaryBalanceSummary | null {
  if (!accounts || accounts.length === 0) {
    return null;
  }

  const activeAccounts = accounts.filter((account) => !account.isArchived);
  if (activeAccounts.length === 0) {
    return null;
  }

  const primaryAccount =
    activeAccounts.find((account) => account.isDefault) ?? activeAccounts[0];
  const primaryCurrency = primaryAccount.currency.trim().toUpperCase();

  const totalAmount = activeAccounts
    .filter(
      (account) => account.currency.trim().toUpperCase() === primaryCurrency,
    )
    .reduce((sum, account) => sum + Number(account.currentBalance || 0), 0);

  return {
    amount: totalAmount,
    currency: primaryCurrency,
  };
}
