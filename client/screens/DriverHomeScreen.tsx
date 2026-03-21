import React from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { tripApi } from "@/lib/api";
import { Trip } from "@/types";

const TARGET_INCOME = 3_000_000;

function StatCard({
  icon,
  value,
  label,
  color,
}: {
  icon: keyof typeof Feather.glyphMap;
  value: string;
  label: string;
  color: string;
}) {
  const { theme } = useTheme();
  return (
    <View style={[styles.statCard, { backgroundColor: theme.backgroundDefault }]}>
      <View style={[styles.statIcon, { backgroundColor: color + "18" }]}>
        <Feather name={icon} size={20} color={color} />
      </View>
      <ThemedText type="h3" style={{ color }}>
        {value}
      </ThemedText>
      <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 2 }}>
        {label}
      </ThemedText>
    </View>
  );
}

function MonthTripCard({ trip }: { trip: Trip }) {
  const { theme } = useTheme();
  const isCompleted = trip.status === "completed";
  const statusColor =
    isCompleted
      ? theme.textSecondary
      : trip.status === "confirmed"
        ? Colors.light.success
        : Colors.light.warning;
  const statusLabel =
    isCompleted ? "완료" : trip.status === "confirmed" ? "확정" : "모집중";

  let dateStr = "";
  try {
    const d = new Date(trip.departureDate);
    dateStr = format(d, "M.dd (E) HH:mm", { locale: ko });
  } catch {
    dateStr = trip.departureDate;
  }

  return (
    <View style={[styles.todayCard, { backgroundColor: theme.backgroundDefault }]}>
      <View style={styles.todayCardLeft}>
        <ThemedText type="body" style={{ fontWeight: "600" }} numberOfLines={1}>
          {trip.destination}
        </ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {trip.departure} · {dateStr}
        </ThemedText>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: statusColor + "18" }]}>
        <ThemedText type="small" style={{ color: statusColor, fontWeight: "600" }}>
          {statusLabel}
        </ThemedText>
      </View>
    </View>
  );
}

export default function DriverHomeScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useUser();

  const { data: trips = [] } = useQuery<Trip[]>({
    queryKey: ["/api/trips/driver", user?.id],
    queryFn: () =>
      user ? tripApi.getByDriver(user.id) : Promise.resolve([]),
    enabled: !!user,
  });

  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();

  const monthTrips = trips.filter((t) => {
    try {
      const d = new Date(t.departureDate);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    } catch {
      return false;
    }
  });

  const completedTrips = trips.filter((t) => t.status === "completed");
  const monthCompleted = monthTrips.filter((t) => t.status === "completed");

  const monthIncome = monthCompleted.reduce(
    (sum, t) => sum + t.pricePerPerson * t.currentPassengers,
    0,
  );
  const incomeProgress = Math.min(monthIncome / TARGET_INCOME, 1);

  const completionRate =
    trips.length > 0
      ? Math.round((completedTrips.length / trips.length) * 100)
      : 0;
  const avgRating = 4.8;

  const sortedMonthTrips = React.useMemo(() => {
    const active = monthTrips
      .filter((t) => t.status !== "completed")
      .sort((a, b) => {
        try {
          return new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime();
        } catch {
          return 0;
        }
      });
    const completed = monthTrips
      .filter((t) => t.status === "completed")
      .sort((a, b) => {
        try {
          return new Date(b.departureDate).getTime() - new Date(a.departureDate).getTime();
        } catch {
          return 0;
        }
      });
    return [...active, ...completed];
  }, [monthTrips]);

  const initial = user?.name?.charAt(0) || "기";

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing["2xl"],
          paddingHorizontal: Spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.springify()}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                환영합니다
              </ThemedText>
              <ThemedText type="h2" style={{ marginTop: 2 }}>
                {user?.name}님
              </ThemedText>
            </View>
            <Pressable
              onPress={() => Haptics.selectionAsync()}
              style={[styles.iconBtn, { backgroundColor: theme.backgroundDefault }]}
            >
              <Feather name="bell" size={20} color={theme.text} />
            </Pressable>
            <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
              <ThemedText type="body" style={{ color: "#fff", fontWeight: "700" }}>
                {initial}
              </ThemedText>
            </View>
          </View>

          <View style={[styles.incomeCard, { backgroundColor: theme.primary }]}>
            <ThemedText
              type="small"
              style={{ color: "rgba(255,255,255,0.8)", marginBottom: Spacing.xs }}
            >
              이번 달 수입
            </ThemedText>
            <ThemedText
              style={{ fontSize: 26, lineHeight: 34, fontWeight: "700", color: "#fff", letterSpacing: -1 }}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              numberOfLines={1}
            >
              {monthIncome.toLocaleString()}원
            </ThemedText>
            {monthIncome > 0 ? (
              <View style={styles.incomeGrowth}>
                <Feather
                  name="trending-up"
                  size={14}
                  color="rgba(255,255,255,0.9)"
                />
                <ThemedText
                  type="small"
                  style={{ color: "rgba(255,255,255,0.9)", marginLeft: 4 }}
                >
                  목표까지 {(TARGET_INCOME - monthIncome).toLocaleString()}원
                </ThemedText>
              </View>
            ) : (
              <ThemedText
                type="small"
                style={{ color: "rgba(255,255,255,0.7)", marginTop: 4 }}
              >
                이번 달 완료된 운행이 없습니다
              </ThemedText>
            )}
            <View style={styles.progressBg}>
              <View style={[styles.progressRow]}>
                <View
                  style={[
                    styles.progressFill,
                    { flex: Math.max(incomeProgress, 0.001) },
                  ]}
                />
                <View style={{ flex: Math.max(1 - incomeProgress, 0) }} />
              </View>
            </View>
            <ThemedText
              type="small"
              style={{ color: "rgba(255,255,255,0.7)", textAlign: "right", marginTop: 4 }}
            >
              목표: {TARGET_INCOME.toLocaleString()}원
            </ThemedText>
          </View>

          <View style={styles.statsRow}>
            <StatCard
              icon="truck"
              value={`${monthTrips.length}건`}
              label="이번달 운행"
              color={theme.primary}
            />
            <StatCard
              icon="star"
              value={`${avgRating}★`}
              label="평균 평점"
              color="#F1C40F"
            />
            <StatCard
              icon="check-circle"
              value={`${completionRate}%`}
              label="완료율"
              color={Colors.light.success}
            />
          </View>

          <View style={styles.sectionHeader}>
            <ThemedText type="h4">이번달 일정</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {sortedMonthTrips.length}건
            </ThemedText>
          </View>

          {sortedMonthTrips.length > 0 ? (
            sortedMonthTrips.map((trip) => <MonthTripCard key={trip.id} trip={trip} />)
          ) : (
            <View
              style={[
                styles.emptyToday,
                { backgroundColor: theme.backgroundDefault },
              ]}
            >
              <Feather name="calendar" size={32} color={theme.textSecondary} />
              <ThemedText
                type="body"
                style={{ color: theme.textSecondary, marginTop: Spacing.sm }}
              >
                이번달 예정된 운행이 없습니다
              </ThemedText>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing["2xl"],
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  incomeCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing["2xl"],
    marginBottom: Spacing.lg,
  },
  incomeGrowth: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  progressBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.3)",
    marginTop: Spacing.lg,
    overflow: "hidden",
  },
  progressRow: {
    flex: 1,
    flexDirection: "row",
    height: 6,
  },
  progressFill: {
    height: 6,
    backgroundColor: "#fff",
    borderRadius: 3,
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing["2xl"],
  },
  statCard: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: "center",
    gap: 4,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  sectionHeader: {
    marginBottom: Spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  todayCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  todayCardLeft: {
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  emptyToday: {
    borderRadius: BorderRadius.lg,
    padding: Spacing["3xl"],
    alignItems: "center",
  },
});
