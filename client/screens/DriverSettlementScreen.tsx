import React, { useState, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { format, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { ko } from "date-fns/locale";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { Trip } from "@/types";
import { tripApi } from "@/lib/api";

const MOCK_RATING = 4.8;

function getMonthKey(d: Date): string {
  return format(d, "yyyy-MM");
}

function getMonthLabel(key: string): string {
  const d = new Date(key + "-01");
  return format(d, "yyyy년 M월", { locale: ko });
}

function SettlementRow({ trip, index }: { trip: Trip; index: number }) {
  const { theme } = useTheme();
  const income = trip.pricePerPerson * trip.currentPassengers;

  let dateStr = "";
  try {
    const d = new Date(trip.departureDate);
    dateStr = format(d, "M.d (E)", { locale: ko });
  } catch {
    dateStr = trip.departureDate;
  }

  return (
    <Animated.View entering={FadeInDown.delay(index * 70).springify()}>
      <View style={[styles.row, { backgroundColor: theme.backgroundDefault }]}>
        <View style={{ flex: 1 }}>
          <ThemedText type="body" style={{ fontWeight: "600" }} numberOfLines={1}>
            {trip.destination}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 2 }}>
            {dateStr} · {trip.currentPassengers}명 탑승
          </ThemedText>
        </View>
        <View style={styles.rightSide}>
          <ThemedText type="body" style={{ color: theme.primary, fontWeight: "700" }}>
            {income.toLocaleString()}원
          </ThemedText>
          <View style={styles.ratingRow}>
            <Feather name="star" size={12} color="#F1C40F" />
            <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 3 }}>
              {MOCK_RATING}
            </ThemedText>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

interface ListItem {
  type: "header" | "trip";
  key: string;
  label?: string;
  income?: number;
  count?: number;
  trip?: Trip;
  tripIndex?: number;
}

export default function DriverSettlementScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useUser();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  const loadTrips = useCallback(async () => {
    if (!user) return;
    const all = await tripApi.getByDriver(user.id);
    setTrips(all.filter((t) => t.status === "completed"));
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [loadTrips]),
  );

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadTrips();
    setIsRefreshing(false);
  };

  const totalIncome = trips.reduce(
    (s, t) => s + t.pricePerPerson * t.currentPassengers,
    0,
  );

  const monthMap = React.useMemo(() => {
    const map = new Map<string, Trip[]>();
    for (const trip of trips) {
      try {
        const d = new Date(trip.departureDate);
        const key = getMonthKey(d);
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(trip);
      } catch {
        // skip invalid dates
      }
    }
    return map;
  }, [trips]);

  const sortedMonths = React.useMemo(
    () => Array.from(monthMap.keys()).sort().reverse(),
    [monthMap],
  );

  React.useEffect(() => {
    if (selectedMonth === null && sortedMonths.length > 0) {
      setSelectedMonth(sortedMonths[0]);
    }
  }, [sortedMonths.length]);

  const displayedTrips =
    selectedMonth && monthMap.has(selectedMonth)
      ? monthMap.get(selectedMonth)!
      : [];

  const selectedIncome = displayedTrips.reduce(
    (s, t) => s + t.pricePerPerson * t.currentPassengers,
    0,
  );

  const listItems: ListItem[] = displayedTrips.map((trip, i) => ({
    type: "trip",
    key: `trip-${trip.id}`,
    trip,
    tripIndex: i,
  }));

  return (
    <ThemedView style={{ flex: 1 }}>
      <FlatList
        data={listItems}
        keyExtractor={(item) => item.key}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing["2xl"],
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
        ListHeaderComponent={
          <Animated.View entering={FadeInDown.springify()}>
            <View style={[styles.summaryCard, { backgroundColor: theme.primary }]}>
              <ThemedText
                type="small"
                style={{ color: "rgba(255,255,255,0.8)", marginBottom: 4 }}
              >
                이번 달 수입
              </ThemedText>
              <ThemedText
                style={{
                  fontSize: 30,
                  fontWeight: "700",
                  color: "#fff",
                  letterSpacing: -1,
                }}
              >
                {selectedIncome.toLocaleString()}원
              </ThemedText>
              <ThemedText
                type="small"
                style={{ color: "rgba(255,255,255,0.7)", marginTop: 4 }}
              >
                누적 수입 {totalIncome.toLocaleString()}원 · 완료 {trips.length}건
              </ThemedText>
            </View>

            {sortedMonths.length > 1 ? (
              <View style={styles.monthScroll}>
                {sortedMonths.map((m) => {
                  const isActive = selectedMonth === m;
                  return (
                    <Pressable
                      key={m}
                      style={[
                        styles.monthChip,
                        {
                          backgroundColor: isActive
                            ? theme.primary
                            : theme.backgroundDefault,
                        },
                      ]}
                      onPress={() => {
                        setSelectedMonth(m);
                        Haptics.selectionAsync();
                      }}
                    >
                      <ThemedText
                        type="small"
                        style={{
                          color: isActive ? "#fff" : theme.textSecondary,
                          fontWeight: isActive ? "700" : "400",
                        }}
                      >
                        {getMonthLabel(m)}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {selectedMonth ? (
              <View style={styles.monthSummary}>
                <ThemedText type="h4">{getMonthLabel(selectedMonth)}</ThemedText>
                <ThemedText
                  type="body"
                  style={{ color: theme.primary, fontWeight: "700" }}
                >
                  {selectedIncome.toLocaleString()}원
                </ThemedText>
              </View>
            ) : null}
          </Animated.View>
        }
        renderItem={({ item }) => {
          if (item.type === "trip" && item.trip !== undefined) {
            return (
              <View style={{ marginBottom: Spacing.sm }}>
                <SettlementRow trip={item.trip} index={item.tripIndex ?? 0} />
              </View>
            );
          }
          return null;
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="dollar-sign" size={48} color={theme.textSecondary} />
            <ThemedText
              type="body"
              style={{
                color: theme.textSecondary,
                marginTop: Spacing.lg,
                textAlign: "center",
              }}
            >
              완료된 운행이 없습니다
            </ThemedText>
          </View>
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing["2xl"],
    marginBottom: Spacing.lg,
  },
  monthScroll: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  monthChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  monthSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  rightSide: {
    alignItems: "flex-end",
    gap: 4,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  empty: {
    alignItems: "center",
    paddingTop: 60,
  },
});
