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
import { format } from "date-fns";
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

const FEE_RATE = 0.1;
const CURRENT_YEAR = 2026;
const TEAL = "#1ABC9C";
const DARK_BG = "#0D1B2A";

function getMonthKey(d: Date): string {
  return format(d, "yyyy-MM");
}

function getMonthLabel(key: string): string {
  const d = new Date(key + "-01");
  return format(d, "yyyy년 M월", { locale: ko });
}

function SettlementTripCard({ trip, index }: { trip: Trip; index: number }) {
  const { theme } = useTheme();
  const gross = trip.pricePerPerson * trip.currentPassengers;
  const fee = Math.round(gross * FEE_RATE);
  const net = gross - fee;
  const isPending = trip.status !== "completed";

  let dateStr = "";
  try {
    const d = new Date(trip.departureDate);
    dateStr = format(d, "M.dd", { locale: ko });
  } catch {
    dateStr = "-";
  }

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <View style={[cardStyles.container, { backgroundColor: theme.backgroundDefault }]}>
        <View style={cardStyles.header}>
          <View style={{ flex: 1 }}>
            <ThemedText type="body" style={{ fontWeight: "700" }} numberOfLines={1}>
              {trip.destination}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 2 }}>
              {dateStr} · {trip.currentPassengers}명 탑승
            </ThemedText>
          </View>
          <View style={[cardStyles.badge, { backgroundColor: TEAL + "20" }]}>
            <ThemedText type="small" style={{ color: TEAL, fontWeight: "700" }}>
              {isPending ? "정산예정" : "정산완료"}
            </ThemedText>
          </View>
        </View>

        <View style={cardStyles.divider} />

        <View style={cardStyles.row}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            거래액
          </ThemedText>
          <ThemedText type="small" style={{ fontWeight: "600" }}>
            {gross.toLocaleString()}원
          </ThemedText>
        </View>
        <View style={cardStyles.row}>
          <ThemedText type="small" style={{ color: Colors.light.error }}>
            플랫폼 수수료 (10%)
          </ThemedText>
          <ThemedText type="small" style={{ color: Colors.light.error }}>
            -{fee.toLocaleString()}원
          </ThemedText>
        </View>
        <View style={[cardStyles.row, cardStyles.netRow]}>
          <ThemedText type="body" style={{ fontWeight: "700", color: TEAL }}>
            정산 금액
          </ThemedText>
          <ThemedText type="body" style={{ fontWeight: "700", color: TEAL }}>
            {net.toLocaleString()}원
          </ThemedText>
        </View>
      </View>
    </Animated.View>
  );
}

const cardStyles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: Spacing.md,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    marginLeft: Spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(0,0,0,0.06)",
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  netRow: {
    marginTop: Spacing.xs,
    marginBottom: 0,
  },
});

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

  const now = new Date();
  const thisMonthKey = getMonthKey(now);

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
      const defaultMonth = sortedMonths.includes(thisMonthKey)
        ? thisMonthKey
        : sortedMonths[0];
      setSelectedMonth(defaultMonth);
    }
  }, [sortedMonths.length]);

  const thisMonthTrips = monthMap.get(thisMonthKey) ?? [];
  const thisMonthGross = thisMonthTrips.reduce(
    (s, t) => s + t.pricePerPerson * t.currentPassengers,
    0,
  );
  const thisMonthFee = Math.round(thisMonthGross * FEE_RATE);
  const thisMonthNet = thisMonthGross - thisMonthFee;

  const yearlyGross = trips
    .filter((t) => {
      try {
        return new Date(t.departureDate).getFullYear() === CURRENT_YEAR;
      } catch {
        return false;
      }
    })
    .reduce((s, t) => s + t.pricePerPerson * t.currentPassengers, 0);

  const displayedTrips = selectedMonth && monthMap.has(selectedMonth)
    ? monthMap.get(selectedMonth)!
    : [];

  return (
    <ThemedView style={{ flex: 1 }}>
      <FlatList
        data={displayedTrips}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingBottom: tabBarHeight + Spacing["2xl"],
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={TEAL}
          />
        }
        ListHeaderComponent={
          <>
            <View style={[styles.topSection, { paddingTop: headerHeight + Spacing.lg }]}>
              <Animated.View entering={FadeInDown.springify()}>
                <ThemedText
                  style={{ fontSize: 22, fontWeight: "700", color: "#fff", marginBottom: Spacing.xl }}
                >
                  정산 현황
                </ThemedText>

                <View style={styles.summaryGrid}>
                  <View style={[styles.summaryCard, { backgroundColor: TEAL }]}>
                    <ThemedText type="small" style={{ color: "rgba(255,255,255,0.8)" }}>
                      이번달 정산 예정
                    </ThemedText>
                    <ThemedText style={{ fontSize: 22, fontWeight: "700", color: "#fff", marginTop: 4 }}>
                      {thisMonthNet.toLocaleString()}원
                    </ThemedText>
                    <ThemedText type="small" style={{ color: "rgba(255,255,255,0.75)", marginTop: 2 }}>
                      수수료 차감 후
                    </ThemedText>
                  </View>

                  <View style={[styles.summaryCard, { backgroundColor: "rgba(255,255,255,0.1)" }]}>
                    <ThemedText type="small" style={{ color: "rgba(255,255,255,0.7)" }}>
                      이번달 거래 총액
                    </ThemedText>
                    <ThemedText style={{ fontSize: 22, fontWeight: "700", color: "#fff", marginTop: 4 }}>
                      {thisMonthGross.toLocaleString()}원
                    </ThemedText>
                    <ThemedText type="small" style={{ color: "rgba(255,255,255,0.6)", marginTop: 2 }}>
                      {thisMonthTrips.length}건 운행
                    </ThemedText>
                  </View>

                  <View style={[styles.summaryCard, { backgroundColor: "rgba(255,255,255,0.1)" }]}>
                    <ThemedText type="small" style={{ color: "rgba(255,255,255,0.7)" }}>
                      수수료(10%)
                    </ThemedText>
                    <ThemedText style={{ fontSize: 22, fontWeight: "700", color: "#fff", marginTop: 4 }}>
                      {thisMonthFee.toLocaleString()}원
                    </ThemedText>
                    <ThemedText type="small" style={{ color: "rgba(255,255,255,0.6)", marginTop: 2 }}>
                      플랫폼 수수료
                    </ThemedText>
                  </View>

                  <View style={[styles.summaryCard, { backgroundColor: "rgba(255,255,255,0.1)" }]}>
                    <ThemedText type="small" style={{ color: "rgba(255,255,255,0.7)" }}>
                      누적 수입
                    </ThemedText>
                    <ThemedText style={{ fontSize: 22, fontWeight: "700", color: "#fff", marginTop: 4 }}>
                      {yearlyGross.toLocaleString()}원
                    </ThemedText>
                    <ThemedText type="small" style={{ color: "rgba(255,255,255,0.6)", marginTop: 2 }}>
                      {CURRENT_YEAR}년 올해
                    </ThemedText>
                  </View>
                </View>
              </Animated.View>
            </View>

            <View style={[styles.listSection, { backgroundColor: theme.background }]}>
              {sortedMonths.length > 1 ? (
                <View style={styles.monthRow}>
                  {sortedMonths.map((m) => {
                    const isActive = selectedMonth === m;
                    return (
                      <Pressable
                        key={m}
                        style={[
                          styles.monthChip,
                          {
                            backgroundColor: isActive ? TEAL : theme.backgroundDefault,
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

              <ThemedText type="h4" style={{ marginBottom: Spacing.lg }}>
                운행별 정산 내역
              </ThemedText>
            </View>
          </>
        }
        renderItem={({ item, index }) => (
          <View style={styles.tripWrapper}>
            <SettlementTripCard trip={item} index={index} />
          </View>
        )}
        ListEmptyComponent={
          <View style={[styles.empty, { backgroundColor: theme.background }]}>
            <Feather name="dollar-sign" size={48} color={theme.textSecondary} />
            <ThemedText
              type="body"
              style={{ color: theme.textSecondary, marginTop: Spacing.lg, textAlign: "center" }}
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
  topSection: {
    backgroundColor: DARK_BG,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing["2xl"],
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  summaryCard: {
    width: "48%",
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  listSection: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  monthRow: {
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
  tripWrapper: {
    paddingHorizontal: Spacing.lg,
  },
  empty: {
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: Spacing.lg,
  },
});
