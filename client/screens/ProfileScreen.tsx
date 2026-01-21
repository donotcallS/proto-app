import React from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Switch,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";

interface SettingsItemProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  destructive?: boolean;
}

function SettingsItem({
  icon,
  title,
  subtitle,
  onPress,
  rightElement,
  destructive,
}: SettingsItemProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      style={[styles.settingsItem, { backgroundColor: theme.backgroundDefault }]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View
        style={[
          styles.iconContainer,
          {
            backgroundColor: destructive
              ? Colors.light.error + "15"
              : theme.primary + "15",
          },
        ]}
      >
        <Feather
          name={icon}
          size={20}
          color={destructive ? Colors.light.error : theme.primary}
        />
      </View>
      <View style={styles.settingsContent}>
        <ThemedText
          type="body"
          style={destructive ? { color: Colors.light.error } : undefined}
        >
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {rightElement ? (
        rightElement
      ) : onPress ? (
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      ) : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user, logout, toggleDriverMode } = useUser();

  const handleLogout = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await logout();
  };

  const handleToggleDriver = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggleDriverMode();
  };

  if (!user) return null;

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <View
        style={[styles.profileCard, { backgroundColor: theme.backgroundDefault }]}
      >
        <View
          style={[
            styles.avatarContainer,
            { backgroundColor: theme.primary + "20" },
          ]}
        >
          <ThemedText type="h1" style={{ color: theme.primary }}>
            {user.name.charAt(0)}
          </ThemedText>
        </View>
        <ThemedText type="h2" style={styles.userName}>
          {user.name}
        </ThemedText>
        <View
          style={[
            styles.roleBadge,
            {
              backgroundColor: user.isDriver
                ? Colors.light.success + "20"
                : theme.primary + "20",
            },
          ]}
        >
          <Feather
            name={user.isDriver ? "truck" : "user"}
            size={14}
            color={user.isDriver ? Colors.light.success : theme.primary}
          />
          <ThemedText
            type="small"
            style={{
              color: user.isDriver ? Colors.light.success : theme.primary,
              fontWeight: "600",
              marginLeft: 6,
            }}
          >
            {user.isDriver ? "버스 기사" : "여행객"}
          </ThemedText>
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          계정 설정
        </ThemedText>
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="truck"
            title="기사 모드"
            subtitle="운행을 등록하고 관리할 수 있어요"
            rightElement={
              <Switch
                value={user.isDriver}
                onValueChange={handleToggleDriver}
                trackColor={{
                  false: theme.border,
                  true: Colors.light.success + "80",
                }}
                thumbColor={user.isDriver ? Colors.light.success : "#FFFFFF"}
              />
            }
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          서비스
        </ThemedText>
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="bell"
            title="알림 설정"
            onPress={() => Haptics.selectionAsync()}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <SettingsItem
            icon="credit-card"
            title="결제 수단"
            onPress={() => Haptics.selectionAsync()}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <SettingsItem
            icon="help-circle"
            title="문의하기"
            onPress={() => Haptics.selectionAsync()}
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          정보
        </ThemedText>
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="file-text"
            title="이용약관"
            onPress={() => Haptics.selectionAsync()}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <SettingsItem
            icon="shield"
            title="개인정보 처리방침"
            onPress={() => Haptics.selectionAsync()}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <SettingsItem icon="info" title="버전" subtitle="1.0.0" />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.settingsGroup}>
          <SettingsItem
            icon="log-out"
            title="로그아웃"
            onPress={handleLogout}
            destructive
          />
        </View>
      </View>

      <View style={styles.footer}>
        <Image
          source={require("../../assets/images/icon.png")}
          style={styles.footerLogo}
          resizeMode="contain"
        />
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          소풍버스
        </ThemedText>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing["2xl"],
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  userName: {
    marginBottom: Spacing.sm,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  settingsGroup: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  settingsItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  settingsContent: {
    flex: 1,
  },
  divider: {
    height: 1,
    marginLeft: 68,
  },
  footer: {
    alignItems: "center",
    marginTop: Spacing.xl,
    marginBottom: Spacing["2xl"],
  },
  footerLogo: {
    width: 40,
    height: 40,
    marginBottom: Spacing.sm,
    opacity: 0.5,
  },
});
