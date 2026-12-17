import { StatusBar } from 'expo-status-bar';
import {
  ArrowLeftRight,
  Banknote,
  Bell,
  CarFront,
  ChartColumn,
  House,
  KeyRound,
  Layers,
  ShoppingBag,
  SquareArrowDownRight,
  SquareArrowUpRight,
  SquareCheck,
  User,
  Utensils,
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
import { useAuthStore } from '../../store/auth.store';
import { colors } from '../../theme/colors';
import { GoalProgressRing } from './GoalProgressRing';
import {
  formatCurrency,
  type HomeTransactionItem,
  type PeriodFilter,
  SAMPLE_HOME_SUMMARY,
  SAMPLE_TRANSACTIONS_BY_PERIOD,
  type TransactionIconKey,
} from './home.mock';

type BottomTabKey = 'home' | 'analytics' | 'transactions' | 'categories' | 'profile';

const PERIODS: readonly { key: PeriodFilter; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

const BOTTOM_TABS: readonly {
  key: BottomTabKey;
  label: string;
  Icon: typeof House;
}[] = [
  { key: 'home', label: 'Home', Icon: House },
  { key: 'analytics', label: 'Analytics', Icon: ChartColumn },
  { key: 'transactions', label: 'Transactions', Icon: ArrowLeftRight },
  { key: 'categories', label: 'Categories', Icon: Layers },
  { key: 'profile', label: 'Profile', Icon: User },
];

function renderTransactionIcon(icon: TransactionIconKey) {
  switch (icon) {
    case 'salary':
      return <Banknote size={24} color={colors.white} strokeWidth={1.8} />;
    case 'groceries':
      return <ShoppingBag size={24} color={colors.white} strokeWidth={1.8} />;
    case 'rent':
      return <KeyRound size={24} color={colors.white} strokeWidth={1.8} />;
    case 'food':
      return <Utensils size={22} color={colors.white} strokeWidth={1.8} />;
    case 'savings':
      return <CarFront size={24} color={colors.white} strokeWidth={1.8} />;
  }
}

function TransactionRow({ item }: { item: HomeTransactionItem }) {
  const isExpense = item.amount < 0;

  return (
    <View style={styles.txRow}>
      <View style={[styles.txIconBadge, { backgroundColor: item.iconBg }]}>
        {renderTransactionIcon(item.icon)}
      </View>

      <View style={styles.txMeta}>
        <Text style={styles.txTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.txTime} numberOfLines={1}>
          {item.timeLabel}
        </Text>
      </View>

      <View style={styles.txDivider} />

      <Text style={styles.txCategory} numberOfLines={1}>
        {item.categoryLabel}
      </Text>

      <View style={styles.txDivider} />

      <Text
        style={[styles.txAmount, isExpense ? styles.txAmountExpense : styles.txAmountIncome]}
        numberOfLines={1}
      >
        {formatCurrency(item.amount)}
      </Text>
    </View>
  );
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const [period, setPeriod] = useState<PeriodFilter>('daily');
  const [activeTab, setActiveTab] = useState<BottomTabKey>('home');

  const summary = SAMPLE_HOME_SUMMARY;
  const transactions = SAMPLE_TRANSACTIONS_BY_PERIOD[period];
  const greetingSubtitle = user?.fullName
    ? `Good Morning, ${user.fullName.split(/\s+/)[0]}`
    : 'Good Morning';

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Top Mint Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.greetingRow}>
          <View>
            <Text style={styles.welcomeTitle} accessibilityRole="header">
              Hi, Welcome Back
            </Text>
            <Text style={styles.welcomeSubtitle}>{greetingSubtitle}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            style={({ pressed }) => [styles.bellButton, pressed && styles.pressed]}
          >
            <Bell size={19} color={colors.brandDarkest} strokeWidth={1.8} />
          </Pressable>
        </View>

        {/* Balance & Expense Row */}
        <View style={styles.balanceRow}>
          <View style={styles.balanceCol}>
            <View style={styles.metricLabelRow}>
              <SquareArrowUpRight size={13} color={colors.brandDarkest} strokeWidth={1.9} />
              <Text style={styles.metricLabel}>Total Balance</Text>
            </View>
            <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(summary.totalBalance)}
            </Text>
          </View>

          <View style={styles.balanceDivider} />

          <View style={styles.balanceCol}>
            <View style={styles.metricLabelRow}>
              <SquareArrowDownRight size={13} color={colors.brandDarkest} strokeWidth={1.9} />
              <Text style={styles.metricLabel}>Total Expense</Text>
            </View>
            <Text style={styles.expenseValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(summary.totalExpense)}
            </Text>
          </View>
        </View>

        {/* Expense Progress Pill */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${summary.expensePercent}%` }]}>
            <Text style={styles.progressPercentText}>{summary.expensePercent}%</Text>
          </View>
          <View style={styles.progressLimitWrap}>
            <Text style={styles.progressLimitText}>
              {formatCurrency(summary.expenseLimit)}
            </Text>
          </View>
        </View>

        <View style={styles.statusRow}>
          <SquareCheck size={15} color={colors.brandDarkest} strokeWidth={1.9} />
          <Text style={styles.statusText}>{summary.expenseStatusText}</Text>
        </View>
      </View>

      {/* Main Light Rounded Content Sheet */}
      <View style={styles.sheet}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Savings On Goals Highlight Card */}
          <View style={styles.goalsCard}>
            <View style={styles.goalsLeft}>
              <GoalProgressRing progress={summary.savingsGoalProgress} size={68} strokeWidth={3.5}>
                <CarFront size={30} color={colors.brandDarkest} strokeWidth={1.8} />
              </GoalProgressRing>
              <Text style={styles.goalsCaption}>{summary.savingsGoalLabel}</Text>
            </View>

            <View style={styles.goalsVerticalDivider} />

            <View style={styles.goalsRight}>
              <View style={styles.goalStatRow}>
                <Banknote size={28} color={colors.brandDarkest} strokeWidth={1.7} />
                <View style={styles.goalStatText}>
                  <Text style={styles.goalStatLabel}>Revenue Last Week</Text>
                  <Text style={styles.goalRevenueValue}>
                    {formatCurrency(summary.revenueLastWeek)}
                  </Text>
                </View>
              </View>

              <View style={styles.goalsHorizontalDivider} />

              <View style={styles.goalStatRow}>
                <Utensils size={26} color={colors.brandDarkest} strokeWidth={1.7} />
                <View style={styles.goalStatText}>
                  <Text style={styles.goalStatLabel}>Food Last Week</Text>
                  <Text style={styles.goalFoodValue}>
                    {formatCurrency(summary.foodLastWeek)}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Daily / Weekly / Monthly Segmented Filter */}
          <View style={styles.segmentContainer} accessibilityRole="tablist">
            {PERIODS.map((tab) => {
              const isSelected = tab.key === period;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setPeriod(tab.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.segmentButton,
                    isSelected && styles.segmentButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      isSelected && styles.segmentLabelActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Transactions List */}
          <View style={styles.txList}>
            {transactions.map((item) => (
              <TransactionRow key={item.id} item={item} />
            ))}
          </View>
        </ScrollView>

        {/* Bottom Rounded Navigation Bar */}
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
          accessibilityRole="tablist"
        >
          {BOTTOM_TABS.map(({ key, label, Icon }) => {
            const isSelected = key === activeTab;
            return (
              <Pressable
                key={key}
                onPress={() => setActiveTab(key)}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.bottomTabButton,
                  isSelected && styles.bottomTabButtonActive,
                  pressed && styles.pressed,
                ]}
              >
                <Icon
                  size={23}
                  color={colors.brandDarkest}
                  strokeWidth={isSelected ? 2 : 1.75}
                />
              </Pressable>
            );
          })}
        </View>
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
    paddingHorizontal: 24,
    paddingBottom: 22,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  welcomeTitle: {
    color: colors.brandDarkest,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    includeFontPadding: false,
  },
  welcomeSubtitle: {
    color: colors.brandDarkest,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  bellButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
  },
  balanceCol: {
    flex: 1,
    gap: 4,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricLabel: {
    color: colors.brandDarkest,
    fontSize: 12,
    fontWeight: '500',
  },
  balanceValue: {
    color: colors.white,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    includeFontPadding: false,
  },
  expenseValue: {
    color: colors.accentBlue,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    includeFontPadding: false,
  },
  balanceDivider: {
    width: 1,
    height: 44,
    backgroundColor: colors.surfaceTint,
    marginHorizontal: 14,
  },
  progressTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceLight,
    marginTop: 18,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    minWidth: 58,
    backgroundColor: colors.brandDarkest,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  progressPercentText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  progressLimitWrap: {
    flex: 1,
    alignItems: 'flex-end',
    paddingRight: 16,
  },
  progressLimitText: {
    color: colors.brandDarkest,
    fontSize: 13,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 4,
  },
  statusText: {
    color: colors.brandDarkest,
    fontSize: 14,
    fontWeight: '400',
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
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 24,
  },
  goalsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brandPrimary,
    borderRadius: 30,
    paddingVertical: 18,
    paddingHorizontal: 20,
  },
  goalsLeft: {
    width: 102,
    alignItems: 'center',
    gap: 8,
  },
  goalsCaption: {
    color: colors.brandDarkest,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  goalsVerticalDivider: {
    width: 1.5,
    height: 104,
    backgroundColor: colors.surfaceLight,
    marginHorizontal: 14,
  },
  goalsRight: {
    flex: 1,
    gap: 12,
  },
  goalStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  goalStatText: {
    flex: 1,
    gap: 2,
  },
  goalStatLabel: {
    color: colors.brandDarkest,
    fontSize: 12,
    fontWeight: '400',
  },
  goalRevenueValue: {
    color: colors.brandDarkest,
    fontSize: 16,
    fontWeight: '700',
  },
  goalFoodValue: {
    color: colors.accentBlue,
    fontSize: 16,
    fontWeight: '700',
  },
  goalsHorizontalDivider: {
    height: 1.5,
    backgroundColor: colors.surfaceLight,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceTint,
    borderRadius: 22,
    padding: 6,
    marginTop: 22,
  },
  segmentButton: {
    flex: 1,
    height: 44,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.brandPrimary,
  },
  segmentLabel: {
    color: colors.brandDarkest,
    fontSize: 14,
    fontWeight: '500',
  },
  segmentLabelActive: {
    fontWeight: '600',
  },
  txList: {
    marginTop: 22,
    gap: 18,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  txIconBadge: {
    width: 52,
    height: 52,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txMeta: {
    flex: 1.3,
    marginLeft: 14,
    gap: 3,
  },
  txTitle: {
    color: colors.brandDarkest,
    fontSize: 15,
    fontWeight: '600',
  },
  txTime: {
    color: colors.accentBlue,
    fontSize: 12,
    fontWeight: '600',
  },
  txDivider: {
    width: 1,
    height: 36,
    backgroundColor: colors.brandPrimary,
    opacity: 0.65,
    marginHorizontal: 10,
  },
  txCategory: {
    width: 64,
    color: colors.brandDark,
    fontSize: 13,
    textAlign: 'center',
  },
  txAmount: {
    minWidth: 78,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'right',
  },
  txAmountIncome: {
    color: colors.brandDarkest,
  },
  txAmountExpense: {
    color: colors.accentBlue,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surfaceTint,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  bottomTabButton: {
    width: 54,
    height: 48,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomTabButtonActive: {
    backgroundColor: colors.brandPrimary,
  },
});
