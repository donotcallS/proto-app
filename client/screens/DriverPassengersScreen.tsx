import React from "react";
import { View, StyleSheet, FlatList, ActivityIndicator } from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";

import { RootStackParamList } from "@/types/navigation";
import { useTheme } from "@/hooks/useTheme";
import { bookingApi } from "@/lib/api";
import { Booking } from "@/types";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";

type RouteType = RouteProp<RootStackParamList, "DriverPassengers">;

export default function DriverPassengersScreen() {
  const route = useRoute<RouteType>();
  const { theme } = useTheme();

  const { data, isLoading } = useQuery<Booking[]>({
    queryKey: ["trip-bookings", route.params.tripId],
    queryFn: () => bookingApi.getByTrip(route.params.tripId),
  });

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const bookings = data ?? [];
  const totalPassengers = bookings.reduce((sum, b) => sum + b.seats, 0);
  const totalRevenue = bookings.reduce((sum, b) => sum + b.totalPrice, 0);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 120 }}
      data={bookings}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View style={[styles.summaryCard, { backgroundColor: theme.backgroundDefault }]}>
          <ThemedText type="h4">{route.params.tripName}</ThemedText>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>예약자 수</ThemedText>
              <ThemedText type="h3" style={{ marginTop: 4 }}>{bookings.length}</ThemedText>
            </View>
            <View style={styles.summaryItem}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>총 탑승 인원</ThemedText>
              <ThemedText type="h3" style={{ marginTop: 4 }}>{totalPassengers}</ThemedText>
            </View>
            <View style={styles.summaryItem}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>총 금액</ThemedText>
              <ThemedText type="h3" style={{ marginTop: 4, color: theme.primary }}>
                {totalRevenue.toLocaleString()}원
              </ThemedText>
            </View>
          </View>
        </View>
      }
      renderItem={({ item }) => (
        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.nameRow}>
            <View style={[styles.avatar, { backgroundColor: theme.primary + "20" }]}>
              <Feather name="user" size={16} color={theme.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText type="h4">{item.userName}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 4 }}>
                {item.userPhone || "연락처 없음"}
              </ThemedText>
            </View>
          </View>

          <View style={styles.metaRow}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              예약 좌석
            </ThemedText>
            <ThemedText type="body">{item.seats}명</ThemedText>
          </View>

          <View style={styles.metaRow}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              결제 금액
            </ThemedText>
            <ThemedText type="body" style={{ color: theme.primary, fontWeight: "700" }}>
              {item.totalPrice.toLocaleString()}원
            </ThemedText>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.center}>
          <Feather name="users" size={42} color={theme.textSecondary} />
          <ThemedText style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
            탑승자가 없습니다
          </ThemedText>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 80 },
  summaryCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  summaryRow: {
    marginTop: Spacing.lg,
    gap: Spacing.md,
  },
  summaryItem: {
    marginBottom: Spacing.sm,
  },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.sm,
  },
});