import { useRouter } from 'expo-router';
import {
  ArrowLeftRight,
  ChartColumn,
  House,
  Layers,
  User,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

export type BottomTabKey =
  | 'home'
  | 'analytics'
  | 'transactions'
  | 'categories'
  | 'profile';

const BOTTOM_TABS: readonly {
  key: BottomTabKey;
  label: string;
  route?: '/home' | '/profile';
  Icon: typeof House;
}[] = [
  { key: 'home', label: 'Home', route: '/home', Icon: House },
  { key: 'analytics', label: 'Analytics', Icon: ChartColumn },
  { key: 'transactions', label: 'Transactions', Icon: ArrowLeftRight },
  { key: 'categories', label: 'Categories', Icon: Layers },
  { key: 'profile', label: 'Profile', route: '/profile', Icon: User },
];

type BottomNavBarProps = {
  activeTab: BottomTabKey;
  onSelectTab?: (tab: BottomTabKey) => void;
};

export function BottomNavBar({ activeTab, onSelectTab }: BottomNavBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handlePress = (tab: (typeof BOTTOM_TABS)[number]) => {
    if (tab.key === activeTab) return;
    if (tab.route) {
      router.replace(tab.route);
      return;
    }
    onSelectTab?.(tab.key);
  };

  return (
    <View
      style={[
        styles.bottomBar,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
      accessibilityRole="tablist"
    >
      {BOTTOM_TABS.map((tab) => {
        const isSelected = tab.key === activeTab;
        const { Icon } = tab;
        return (
          <Pressable
            key={tab.key}
            onPress={() => handlePress(tab)}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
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
  );
}

const styles = StyleSheet.create({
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
  pressed: {
    opacity: 0.7,
  },
});
