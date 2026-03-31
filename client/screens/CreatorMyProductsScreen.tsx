import React, { useState, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
  RefreshControl,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { format, differenceInDays } from "date-fns";
import { ko } from "date-fns/locale";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { Trip, User } from "@/types";
import { tripApi } from "@/lib/api";
import { RootStackParamList } from "@/types/navigation";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

type FilterType =
  | "recruiting"
  | "confirmed_pending_driver"
  | "confirmed"
  | "completed";

const FILTERS: { key: FilterType; label: string }[] = [
  { key: "recruiting", label: "모집중" },
  { key: "confirmed_pending_driver", label: "배정대기" },
  { key: "confirmed", label: "확정" },
  { key: "completed", label: "완료" },
];

const MOCK_RATING = 4.8;

interface CreatorTripCardProps {
  trip: Trip;
  filter: FilterType;
  index: number;
  drivers: User[];
  onPassengers: () => void;
  onAssignDriver: (tripId: string, driverId: string, driverName: string) => void;
}

function CreatorTripCard({
  trip,
  filter,
  index,
  drivers,
  onPassengers,
  onAssignDriver,
}: CreatorTripCardProps) {
  const { theme } = useTheme();
  const fillRatio =
    trip.maxPassengers > 0
      ? Math.min(trip.currentPassengers / trip.maxPassengers, 1)
      : 0;
  const emptyRatio = Math.max(1 - fillRatio, 0);
  const expectedIncome = trip.pricePerPerson * trip.currentPassengers;

  let dateStr = "";
  let daysLeft = 0;
  try {
    const d = new Date(trip.departureDate);
    dateStr = format(d, "M.d (E) HH:mm", { locale: ko });
    daysLeft = differenceInDays(d, new Date());
  } catch {
    dateStr = trip.departureDate;
  }

  const needMore = trip.minPassengers - trip.currentPassengers;

  const statusBg =
    filter === "recruiting"
      ? Colors.light.warning + "20"
      : filter === "confirmed_pending_driver"
        ? "#8E44AD20"
        : filter === "confirmed"
          ? Colors.light.success + "20"
          : theme.border;

  const statusColor =
    filter === "recruiting"
      ? Colors.light.warning
      : filter === "confirmed_pending_driver"
        ? "#8E44AD"
        : filter === "confirmed"
          ? Colors.light.success
          : theme.textSecondary;

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
      <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
        <View style={styles.cardHeader}>
          <ThemedText type="h4" style={{ flex: 1 }} numberOfLines={1}>
            {trip.destination}
          </ThemedText>
          <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
            <ThemedText
              type="small"
              style={{ color: statusColor, fontWeight: "600" }}
            >
              {FILTERS.find((f) => f.key === filter)?.label}
            </ThemedText>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Feather name="map-pin" size={12} color={theme.textSecondary} />
          <ThemedText
            type="small"
            style={{ color: theme.textSecondary, marginLeft: 4 }}
          >
            {trip.departure} 출발 · {dateStr}
          </ThemedText>
        </View>

        {filter === "confirmed" ? (
          <View
            style={[
              styles.confirmedBadge,
              { backgroundColor: Colors.light.success + "15" },
            ]}
          >
            <Feather name="check-circle" size={14} color={Colors.light.success} />
            <ThemedText
              type="small"
              style={{
                color: Colors.light.success,
                marginLeft: 6,
                fontWeight: "600",
              }}
            >
              상품 확정! 탑승자 {trip.currentPassengers}명 · 기사 {trip.driverName || "미지정"}
            </ThemedText>
          </View>
        ) : filter === "recruiting" ? (
          <>
            <View style={styles.recruitingMeta}>
              {needMore > 0 ? (
                <ThemedText type="small" style={{ color: theme.primary }}>
                  {needMore}명 더 모이면 기사 배정 단계로 이동
                </ThemedText>
              ) : (
                <ThemedText type="small" style={{ color: Colors.light.success }}>
                  최소 인원 달성!
                </ThemedText>
              )}
              {daysLeft >= 0 ? (
                <View
                  style={[
                    styles.ddayBadge,
                    {
                      backgroundColor:
                        daysLeft <= 3
                          ? Colors.light.error + "18"
                          : theme.primary + "15",
                    },
                  ]}
                >
                  <ThemedText
                    type="small"
                    style={{
                      color: daysLeft <= 3 ? Colors.light.error : theme.primary,
                      fontWeight: "600",
                    }}
                  >
                    {daysLeft === 0 ? "D-Day" : `D-${daysLeft}`}
                  </ThemedText>
                </View>
              ) : null}
            </View>
            <View style={styles.progressRow}>
              <View style={[styles.progressBg, { backgroundColor: theme.border }]}>
                <View style={styles.progressInner}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        flex: Math.max(fillRatio, 0.001),
                        backgroundColor: theme.primary,
                      },
                    ]}
                  />
                  <View style={{ flex: Math.max(emptyRatio, 0) }} />
                </View>
              </View>
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary, marginLeft: Spacing.sm }}
              >
                {trip.currentPassengers}/{trip.maxPassengers}명
              </ThemedText>
            </View>
          </>
        ) : filter === "confirmed_pending_driver" ? (
          <View style={{ marginBottom: Spacing.md }}>
            <ThemedText type="small" style={{ color: "#8E44AD", marginBottom: 10 }}>
              최소 인원 충족. 기사 배정이 필요합니다.
            </ThemedText>
            <View style={styles.driverWrap}>
              {drivers.length > 0 ? (
                drivers.map((driver) => (
                  <Pressable
                    key={driver.id}
                    style={[styles.assignBtn, { borderColor: theme.border }]}
                    onPress={() => onAssignDriver(trip.id, driver.id, driver.name)}
                  >
                    <Feather name="user-check" size={14} color={theme.primary} />
                    <ThemedText
                      type="small"
                      style={{ color: theme.text, marginLeft: 6, fontWeight: "600" }}
                    >
                      {driver.name}
                    </ThemedText>
                  </Pressable>
                ))
              ) : (
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  배정 가능한 기사 계정이 없습니다.
                </ThemedText>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.completedMeta}>
            <View style={styles.incomeRow}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                최종 수입
              </ThemedText>
              <ThemedText
                type="body"
                style={{ color: theme.primary, fontWeight: "700" }}
              >
                {expectedIncome.toLocaleString()}원
              </ThemedText>
            </View>
            <View style={styles.ratingRow}>
              <Feather name="star" size={14} color="#F1C40F" />
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary, marginLeft: 4 }}
              >
                별점 {MOCK_RATING}
              </ThemedText>
            </View>
          </View>
        )}

        {filter !== "confirmed_pending_driver" && filter !== "completed" ? (
          <View style={styles.incomeRow}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              예상 수입
            </ThemedText>
            <ThemedText
              type="body"
              style={{ color: theme.primary, fontWeight: "700" }}
            >
              {expectedIncome.toLocaleString()}원
            </ThemedText>
          </View>
        ) : null}

        <View style={styles.buttonRow}>
          <Pressable
            style={[styles.outlineBtn, { borderColor: theme.border }]}
            onPress={() => Haptics.selectionAsync()}
          >
            <ThemedText type="small" style={{ color: theme.text, fontWeight: "600" }}>
              {filter === "confirmed"
                ? "일정 확인"
                : filter === "completed"
                  ? "정산 보기"
                  : "알림 발송"}
            </ThemedText>
          </Pressable>
          <Pressable
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
            onPress={() => {
              Haptics.selectionAsync();
              onPassengers();
            }}
          >
            <ThemedText type="small" style={{ color: "#fff", fontWeight: "600" }}>
              탑승자 명단
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

export default function CreatorMyProductsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useUser();
  const navigation = useNavigation<NavProp>();

  const [filter, setFilter] = useState<FilterType>("recruiting");
  const [trips, setTrips] = useState<Trip[]>([]);
  const [drivers, setDrivers] = useState<User[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadTrips = useCallback(async () => {
    if (!user) return;
    const data = await tripApi.getByCreator(user.id);
    setTrips(data);
  }, [user]);

  const loadDrivers = useCallback(async () => {
    const data = await tripApi.getAvailableDrivers();
    setDrivers(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
      loadDrivers();
    }, [loadTrips, loadDrivers]),
  );

  const onRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([loadTrips(), loadDrivers()]);
    setIsRefreshing(false);
  };

  const handleAssignDriver = async (tripId: string, driverId: string, driverName: string) => {
    try {
      await tripApi.assignDriver(tripId, driverId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("기사 배정 완료", `${driverName} 기사님이 배정되었습니다.`);
      await loadTrips();
    } catch (error) {
      console.error("Failed to assign driver:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("오류", "기사 배정에 실패했습니다.");
    }
  };

  const filtered = trips.filter((t) => t.status === filter);

  const filterCounts: Record<FilterType, number> = {
    recruiting: trips.filter((t) => t.status === "recruiting").length,
    confirmed_pending_driver: trips.filter((t) => t.status === "confirmed_pending_driver").length,
    confirmed: trips.filter((t) => t.status === "confirmed").length,
    completed: trips.filter((t) => t.status === "completed").length,
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <View
        style={[
          styles.filterBar,
          {
            paddingTop: headerHeight + Spacing.md,
            backgroundColor: theme.backgroundRoot,
            borderBottomColor: theme.border,
          },
        ]}
      >
        {FILTERS.map((f) => {
          const isActive = filter === f.key;
          return (
            <Pressable
              key={f.key}
              style={[
                styles.filterBtn,
                {
                  borderBottomWidth: isActive ? 2 : 0,
                  borderBottomColor: theme.primary,
                },
              ]}
              onPress={() => {
                setFilter(f.key);
                Haptics.selectionAsync();
              }}
            >
              <ThemedText
                type="body"
                style={{
                  color: isActive ? theme.primary : theme.textSecondary,
                  fontWeight: isActive ? "700" : "400",
                }}
              >
                {f.label}
              </ThemedText>
              {filterCounts[f.key] > 0 ? (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: isActive ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <ThemedText
                    type="small"
                    style={{
                      color: isActive ? "#fff" : theme.textSecondary,
                      fontSize: 10,
                    }}
                  >
                    {filterCounts[f.key]}
                  </ThemedText>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingTop: Spacing.lg,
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
        renderItem={({ item, index }) => (
          <CreatorTripCard
            trip={item}
            filter={filter}
            index={index}
            drivers={drivers}
            onAssignDriver={handleAssignDriver}
            onPassengers={() =>
              navigation.navigate("DriverPassengers", {
                tripId: item.id,
                tripName: item.destination,
              })
            }
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="inbox" size={48} color={theme.textSecondary} />
            <ThemedText
              type="body"
              style={{
                color: theme.textSecondary,
                marginTop: Spacing.lg,
                textAlign: "center",
              }}
            >
              {filter === "recruiting"
                ? "모집중인 상품이 없습니다"
                : filter === "confirmed_pending_driver"
                  ? "기사 배정 대기 상품이 없습니다"
                  : filter === "confirmed"
                    ? "확정된 상품이 없습니다"
                    : "완료된 상품이 없습니다"}
            </ThemedText>
          </View>
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  filterBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  filterBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    gap: Spacing.xs,
  },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  confirmedBadge: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
  },
  recruitingMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  ddayBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  progressBg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressInner: {
    flex: 1,
    flexDirection: "row",
    height: 6,
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
  },
  completedMeta: {
    marginBottom: Spacing.md,
    gap: Spacing.xs,
  },
  incomeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  buttonRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  outlineBtn: {
    flex: 1,
    height: 40,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtn: {
    flex: 1,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
  },
  driverWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  assignBtn: {
    minHeight: 36,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
});