import { colors } from '../../theme/colors';

export type PeriodFilter = 'daily' | 'weekly' | 'monthly';

export type TransactionIconKey = 'salary' | 'groceries' | 'rent' | 'food' | 'savings';

export interface HomeTransactionItem {
  id: string;
  title: string;
  timeLabel: string;
  categoryLabel: string;
  amount: number;
  icon: TransactionIconKey;
  iconBg: string;
}

export interface HomeSummaryData {
  totalBalance: number;
  totalExpense: number;
  expenseLimit: number;
  expensePercent: number;
  expenseStatusText: string;
  savingsGoalLabel: string;
  savingsGoalProgress: number; // 0..1
  revenueLastWeek: number;
  foodLastWeek: number;
}

export const SAMPLE_HOME_SUMMARY: HomeSummaryData = {
  totalBalance: 7783.0,
  totalExpense: -1187.4,
  expenseLimit: 20000.0,
  expensePercent: 30,
  expenseStatusText: '30% Of Your Expenses, Looks Good.',
  savingsGoalLabel: 'Savings\nOn Goals',
  savingsGoalProgress: 0.5,
  revenueLastWeek: 4000.0,
  foodLastWeek: -100.0,
};

export const SAMPLE_TRANSACTIONS_BY_PERIOD: Record<PeriodFilter, HomeTransactionItem[]> = {
  monthly: [
    {
      id: 'tx-salary',
      title: 'Salary',
      timeLabel: '18:27 - April 30',
      categoryLabel: 'Monthly',
      amount: 4000.0,
      icon: 'salary',
      iconBg: colors.iconBlueLight,
    },
    {
      id: 'tx-groceries',
      title: 'Groceries',
      timeLabel: '17:00 - April 24',
      categoryLabel: 'Pantry',
      amount: -100.0,
      icon: 'groceries',
      iconBg: colors.iconBlueMedium,
    },
    {
      id: 'tx-rent',
      title: 'Rent',
      timeLabel: '8:30 - April 15',
      categoryLabel: 'Rent',
      amount: -674.4,
      icon: 'rent',
      iconBg: colors.accentBlue,
    },
  ],
  weekly: [
    {
      id: 'tx-w-freelance',
      title: 'Freelance',
      timeLabel: '14:15 - April 28',
      categoryLabel: 'Income',
      amount: 850.0,
      icon: 'salary',
      iconBg: colors.iconBlueLight,
    },
    {
      id: 'tx-w-groceries',
      title: 'Groceries',
      timeLabel: '17:00 - April 24',
      categoryLabel: 'Pantry',
      amount: -100.0,
      icon: 'groceries',
      iconBg: colors.iconBlueMedium,
    },
    {
      id: 'tx-w-dinner',
      title: 'Dinner',
      timeLabel: '19:45 - April 22',
      categoryLabel: 'Food',
      amount: -48.5,
      icon: 'food',
      iconBg: colors.accentBlue,
    },
  ],
  daily: [
    {
      id: 'tx-d-coffee',
      title: 'Coffee',
      timeLabel: '08:15 - Today',
      categoryLabel: 'Food',
      amount: -6.5,
      icon: 'food',
      iconBg: colors.iconBlueLight,
    },
    {
      id: 'tx-d-groceries',
      title: 'Mini Mart',
      timeLabel: '12:40 - Today',
      categoryLabel: 'Pantry',
      amount: -24.2,
      icon: 'groceries',
      iconBg: colors.iconBlueMedium,
    },
  ],
};

export function formatCurrency(amount: number): string {
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const [whole, fraction] = abs.toFixed(2).split('.');
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${isNegative ? '-' : ''}$${withCommas}.${fraction}`;
}
