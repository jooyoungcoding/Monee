import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowLeft,
  Bell,
  Headset,
  LogOut,
  Settings,
  ShieldCheck,
  UserRound,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNavBar } from '../../components/BottomNavBar';
import { useAuthStore } from '../../store/auth.store';
import { colors } from '../../theme/colors';
import { useLogout } from '../auth/useLogout';

const AVATAR_SIZE = 112;

type ProfileMenuKey = 'edit' | 'security' | 'setting' | 'help' | 'logout';

interface ProfileMenuItem {
  key: ProfileMenuKey;
  label: string;
  badgeColor: string;
  Icon: typeof UserRound;
}

const MENU_ITEMS: readonly ProfileMenuItem[] = [
  { key: 'edit', label: 'Edit Profile', badgeColor: colors.iconBlueLight, Icon: UserRound },
  { key: 'security', label: 'Security', badgeColor: colors.iconBlueMedium, Icon: ShieldCheck },
  { key: 'setting', label: 'Setting', badgeColor: colors.accentBlue, Icon: Settings },
  { key: 'help', label: 'Help', badgeColor: colors.iconBlueLight, Icon: Headset },
  { key: 'logout', label: 'Logout', badgeColor: colors.iconBlueMedium, Icon: LogOut },
];

function getInitials(fullName: string | undefined): string {
  if (!fullName?.trim()) return '';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const logoutMutation = useLogout();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const initials = getInitials(user?.fullName);

  const handleBack = () => {
    router.replace('/home');
  };

  const handleConfirmLogout = () => {
    if (logoutMutation.isPending) return;
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        setShowLogoutModal(false);
        router.replace('/login');
      },
    });
  };

  const handleMenuPress = (key: ProfileMenuKey) => {
    if (key === 'logout') {
      if (logoutMutation.isPending) return;
      setShowLogoutModal(true);
      return;
    }

    const item = MENU_ITEMS.find((entry) => entry.key === key);
    if (item) {
      Alert.alert(item.label, `${item.label} screen is coming soon.`);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Top Mint Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Back to Home"
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color={colors.white} strokeWidth={2.2} />
        </Pressable>

        <Text style={styles.headerTitle} accessibilityRole="header">
          Profile
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          style={({ pressed }) => [styles.bellButton, pressed && styles.pressed]}
        >
          <Bell size={18} color={colors.brandDarkest} strokeWidth={1.9} />
        </Pressable>
      </View>

      {/* Rounded Light Card with Overlapping Avatar */}
      <View style={styles.sheetOuter}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatarCircle}>
            {initials ? (
              <Text style={styles.avatarInitials}>{initials}</Text>
            ) : (
              <UserRound size={46} color={colors.brandDarkest} strokeWidth={1.7} />
            )}
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.userName} numberOfLines={1}>
            {user?.fullName ?? 'John Smith'}
          </Text>

          <View style={styles.menuList}>
            {MENU_ITEMS.map(({ key, label, badgeColor, Icon }) => {
              const isLoggingOut = key === 'logout' && logoutMutation.isPending;
              return (
                <Pressable
                  key={key}
                  onPress={() => handleMenuPress(key)}
                  disabled={isLoggingOut}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityState={
                    key === 'logout'
                      ? { busy: isLoggingOut, disabled: isLoggingOut }
                      : undefined
                  }
                  style={({ pressed }) => [
                    styles.menuRow,
                    (pressed || isLoggingOut) && styles.pressed,
                  ]}
                >
                  <View style={[styles.menuBadge, { backgroundColor: badgeColor }]}>
                    {isLoggingOut ? (
                      <ActivityIndicator color={colors.white} />
                    ) : (
                      <Icon size={24} color={colors.white} strokeWidth={1.9} />
                    )}
                  </View>
                  <Text style={styles.menuLabel}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <BottomNavBar activeTab="profile" />
      </View>

      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!logoutMutation.isPending) setShowLogoutModal(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!logoutMutation.isPending) setShowLogoutModal(false);
            }}
            accessibilityLabel="Dismiss logout confirmation"
          />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Logout</Text>
            <Text style={styles.modalMessage}>
              Are you sure you want to log out?
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setShowLogoutModal(false)}
                disabled={logoutMutation.isPending}
                accessibilityRole="button"
                accessibilityLabel="No"
                style={({ pressed }) => [
                  styles.modalNoButton,
                  (pressed || logoutMutation.isPending) && styles.pressed,
                ]}
              >
                <Text style={styles.modalNoText}>No</Text>
              </Pressable>

              <Pressable
                onPress={handleConfirmLogout}
                disabled={logoutMutation.isPending}
                accessibilityRole="button"
                accessibilityLabel="Yes"
                accessibilityState={{
                  busy: logoutMutation.isPending,
                  disabled: logoutMutation.isPending,
                }}
                style={({ pressed }) => [
                  styles.modalYesButton,
                  (pressed || logoutMutation.isPending) && styles.pressed,
                ]}
              >
                {logoutMutation.isPending ? (
                  <ActivityIndicator color={colors.brandDarkest} />
                ) : (
                  <Text style={styles.modalYesText}>Yes</Text>
                )}
              </Pressable>
            </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: AVATAR_SIZE / 2 + 24,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    color: colors.brandDarkest,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    includeFontPadding: false,
  },
  bellButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetOuter: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 56,
    borderTopRightRadius: 56,
  },
  avatarWrap: {
    alignItems: 'center',
    marginTop: -(AVATAR_SIZE / 2),
  },
  avatarCircle: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    color: colors.brandDarkest,
    fontSize: 34,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 32,
    paddingTop: 14,
    paddingBottom: 24,
  },
  userName: {
    color: colors.brandDarkest,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  menuList: {
    marginTop: 30,
    gap: 20,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  menuBadge: {
    width: 54,
    height: 54,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuLabel: {
    color: colors.brandDarkest,
    fontSize: 16,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.7,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    backgroundColor: 'rgba(14, 62, 62, 0.35)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.white,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 24,
    alignItems: 'center',
  },
  modalTitle: {
    color: colors.brandDarkest,
    fontSize: 20,
    fontWeight: '700',
  },
  modalMessage: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 8,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 22,
  },
  modalNoButton: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalNoText: {
    color: colors.brandDarkest,
    fontSize: 15,
    fontWeight: '600',
  },
  modalYesButton: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalYesText: {
    color: colors.brandDarkest,
    fontSize: 15,
    fontWeight: '700',
  },
});
