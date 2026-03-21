import React, { useState, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { Trip } from "@/types";
import { tripApi } from "@/lib/api";

const MOCK_RATING = 4.8;

function SettlementRow({ trip, index }: { trip: Trip; index: number }) {
  const { theme } = useTheme();
  const income = trip.pricePerPerson * trip.currentPassengers;

  let dateStr = '';
  try {
    const d = new Date(trip.departureDate);
    dateStr = format(d, 'M.d (E)', { locale: ko });
  } catch {
    dateStr = trip.departureDate;
  }

  return (
    <Animated.View entering={FadeInDown.delay(index * 70).springify()}>
      <View style={[styles.row, { backgroundColor: theme.backgroundDefault }]}>
        <View style={{ flex: 1 }}>
          <ThemedText type="body" style={{ fontWeight: '600' }} numberOfLines={1}>
            {trip.destination}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 2 }}>
            {dateStr} · {trip.currentPassengers}명 탑승
          </ThemedText>
        </View>
        <View style={styles.rightSide}>
          <ThemedText type="body" style={{ color: theme.primary, fontWeight: '700' }}>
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

export default function DriverSettlementScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useUser();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadTrips = useCallback(async () => {
    if (!user) return;
    const all = await tripApi.getByDriver(user.id);
    setTrips(all.filter(t => t.status === 'completed'));
  }, [user]);

  useFocusEffect(useCallback(() => {
    loadTrips();
  }, [loadTrips]));

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadTrips();
    setIsRefreshing(false);
  };

  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();

  const monthTrips = trips.filter(t => {
    try {
      const d = new Date(t.departureDate);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    } catch { return false; }
  });

  const monthIncome = monthTrips.reduce((s, t) => s + t.pricePerPerson * t.currentPassengers, 0);
  const totalIncome = trips.reduce((s, t) => s + t.pricePerPerson * t.currentPassengers, 0);

  return (
    <ThemedView style={{ flex: 1 }}>
      <FlatList
        data={trips}
        keyExtractor={item => item.id}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing["2xl"],
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
        ListHeaderComponent={
          <Animated.View entering={FadeInDown.springify()}>
            <View style={[styles.summaryCard, { backgroundColor: theme.primary }]}>
              <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>이번 달 정산</ThemedText>
              <ThemedText style={{ fontSize: 30, fontWeight: '700', color: '#fff', letterSpacing: -1 }}>
                {monthIncome.toLocaleString()}원
              </ThemedText>
              <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>
                누적 수입 {totalIncome.toLocaleString()}원 · 완료 {trips.length}건
              </ThemedText>
            </View>
            {trips.length > 0 ? (
              <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.md }}>
                완료된 운행 내역
              </ThemedText>
            ) : null}
          </Animated.View>
        }
        renderItem={({ item, index }) => (
          <SettlementRow trip={item} index={index} />
        )}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="dollar-sign" size={48} color={theme.textSecondary} />
            <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.lg, textAlign: 'center' }}>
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
    marginBottom: Spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  rightSide: {
    alignItems: 'flex-end',
    gap: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  empty: {
    alignItems: 'center',
    paddingTop: 60,
  },
});
