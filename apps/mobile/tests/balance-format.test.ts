import assert from 'node:assert/strict';
import test from 'node:test';
import {
  convertFormattedBalanceCurrency,
  formatBalanceByCurrencyCode,
  formatBalanceInput,
  formatMoneyWithCurrency,
  getCurrencyOption,
  MAX_BALANCE_INTEGER_DIGITS,
  normalizeFormattedBalanceOnBlur,
  parseFormattedBalance,
  summarizePrimaryBalance,
} from '../src/features/bank-accounts/balance-format.ts';

const USD = getCurrencyOption('USD');
const VND = getCurrencyOption('VND');
const KRW = getCurrencyOption('KRW');

test('formatBalanceInput adds thousand separators and handles decimals for 2-decimal currencies', () => {
  assert.equal(formatBalanceInput('', USD), '');
  assert.equal(formatBalanceInput('0', USD), '0');
  assert.equal(formatBalanceInput('007', USD), '7');
  assert.equal(formatBalanceInput('1234567', USD), '1,234,567');
  assert.equal(formatBalanceInput('1234.', USD), '1,234.');
  assert.equal(formatBalanceInput('1234.5', USD), '1,234.5');
  assert.equal(formatBalanceInput('1234.50', USD), '1,234.50');
  assert.equal(formatBalanceInput('1234.567', USD), '1,234.56');
  assert.equal(formatBalanceInput('.5', USD), '0.5');
  assert.equal(formatBalanceInput('.', USD), '0.');
});

test('formatBalanceInput handles locale decimal trailing comma without breaking thousand backspace', () => {
  // Pressing "," at the end on a locale decimal keyboard inserts a decimal point
  assert.equal(formatBalanceInput('1,234,', USD), '1,234.');
  assert.equal(formatBalanceInput(',', USD), '0.');

  // Backspacing the last digit of "1,234" yields "1,23" -> must become "123", not "1.23"
  assert.equal(formatBalanceInput('1,23', USD), '123');
});

test('formatBalanceInput enforces integer-only input for 0-decimal currencies like VND and KRW', () => {
  assert.equal(formatBalanceInput('15000000', VND), '15,000,000');
  assert.equal(formatBalanceInput('50000', KRW), '50,000');
  assert.equal(formatBalanceInput('1234.', VND), '1,234');

  const tooLong = '9'.repeat(MAX_BALANCE_INTEGER_DIGITS + 3);
  const clamped = formatBalanceInput(tooLong, VND);
  assert.equal(clamped.replace(/,/g, '').length, MAX_BALANCE_INTEGER_DIGITS);
});

test('convertFormattedBalanceCurrency drops fractional part cleanly when switching to 0-decimal currency', () => {
  assert.equal(convertFormattedBalanceCurrency('1,234.56', VND), '1,234');
  assert.equal(convertFormattedBalanceCurrency('0.85', VND), '0');
  assert.equal(convertFormattedBalanceCurrency('15,000,000', USD), '15,000,000');
});

test('normalizeFormattedBalanceOnBlur and parseFormattedBalance handle edge states cleanly', () => {
  assert.equal(normalizeFormattedBalanceOnBlur('1,234.', USD), '1,234');
  assert.equal(normalizeFormattedBalanceOnBlur('1,234.5', USD), '1,234.50');
  assert.equal(normalizeFormattedBalanceOnBlur('1,234', USD), '1,234');

  assert.equal(parseFormattedBalance(''), null);
  assert.equal(parseFormattedBalance('0'), 0);
  assert.equal(parseFormattedBalance('1,234.50'), 1234.5);
  assert.equal(parseFormattedBalance('15,000,000'), 15000000);
});

test('formatMoneyWithCurrency formats prefix and suffix symbols accurately', () => {
  assert.equal(formatMoneyWithCurrency(1250.5, USD), '$1,250.50');
  assert.equal(formatMoneyWithCurrency(1500000, VND), '1,500,000 ₫');
  assert.equal(formatMoneyWithCurrency(50000, KRW), '₩50,000');
});

test('formatBalanceByCurrencyCode formats supported and custom ISO currencies with sign', () => {
  assert.equal(formatBalanceByCurrencyCode(15000000, 'vnd'), '15,000,000 ₫');
  assert.equal(formatBalanceByCurrencyCode(1250.5, 'USD'), '$1,250.50');
  assert.equal(formatBalanceByCurrencyCode(-250.75, 'USD'), '-$250.75');
  assert.equal(formatBalanceByCurrencyCode(3500, 'THB'), '3,500.00 THB');
});

test('summarizePrimaryBalance sums active accounts matching default account currency', () => {
  assert.equal(summarizePrimaryBalance(undefined), null);
  assert.equal(summarizePrimaryBalance([]), null);
  assert.equal(
    summarizePrimaryBalance([
      { currency: 'VND', currentBalance: 500000, isDefault: true, isArchived: true },
    ]),
    null,
  );

  assert.deepEqual(
    summarizePrimaryBalance([
      { currency: 'USD', currentBalance: 200, isDefault: false, isArchived: false },
      { currency: 'VND', currentBalance: 10000000, isDefault: true, isArchived: false },
      { currency: 'VND', currentBalance: 5000000, isDefault: false, isArchived: false },
      { currency: 'VND', currentBalance: 9000000, isDefault: false, isArchived: true },
    ]),
    { amount: 15000000, currency: 'VND' },
  );
});
