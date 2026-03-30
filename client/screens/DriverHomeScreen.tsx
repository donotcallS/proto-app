import React from "react";
import { View, StyleSheet, Pressable, FlatList, ActivityIndicator } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

import { useUser } from "@/context/UserContext";
import { useTheme } from "@/hooks/useTheme";
import { productApi, tripApi } from "@/lib/api";
import { Product, Trip } from "@/types";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";

export default function DriverHomeScreen() {
  const { user } = useUser();
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const { data: assignedProducts, isLoading: isLoadingProducts } = useQuery<Product[]>({
    queryKey: ["driver-assigned-products", user?.id],
    queryFn: () => productApi.getByAssignedDriver(user!.id),
    enabled: !!user?.id,
  });

  const { data: trips, isLoading: isLoadingTrips } = useQuery<Trip[]>({
    queryKey: ["driver-trips", user?.id],
    queryFn: () => tripApi.getByDriver(user!.id),
    enabled: !!user?.id,
  });

  const acceptMutation = useMutation({
    mutationFn: (productId: string) => productApi.acceptAssignment(productId, user!.id),
    onSuccess: async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ["driver-assigned-products", user?.id] });
      await queryClient.invalidateQueries({ queryKey: ["driver-trips", user?.id] });
      await queryClient.invalidateQueries({ queryKey: ["product"] });
      await queryClient.invalidateQueries({ queryKey: ["creator-products"] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (productId: string) => productApi.rejectAssignment(productId, user!.id),
    onSuccess: async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ["driver-assigned-products", user?.id] });
      await queryClient.invalidateQueries({ queryKey: ["product"] });
      await queryClient.invalidateQueries({ queryKey: ["creator-products"] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  if (isLoadingProducts || isLoadingTrips) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const pendingAssignments = (assignedProducts ?? []).filter((p) => p.status === "assignment_pending");
  const activeTrips = (trips ?? []).filter((t) => t.status !== "completed" && t.status !== "cancelled");
  const completedTrips = (trips ?? []).filter((t) => t.status === "completed");
  const monthlyRevenue = completedTrips.reduce(
    (sum, trip) => sum + trip.pricePerPerson * trip.currentPassengers,
    0
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 120 }}
      data={pendingAssignments}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <>
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { backgroundColor: theme.backgroundDefault }]}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>배정 대기</ThemedText>
              <ThemedText type="h2" style={{ marginTop: 6 }}>{pendingAssignments.length}</ThemedText>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: theme.backgroundDefault }]}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>진행 운행</ThemedText>
              <ThemedText type="h2" style={{ marginTop: 6 }}>{activeTrips.length}</ThemedText>
            </View>
          </View>

          <View style={[styles.summaryCard, { backgroundColor: theme.backgroundDefault, marginTop: Spacing.md }]}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>완료 운행 기준 누적 매출</ThemedText>
            <ThemedText type="h2" style={{ marginTop: 6, color: theme.primary }}>
              {monthlyRevenue.toLocaleString()}원
            </ThemedText>
          </View>

          <View style={{ marginTop: Spacing.xl, marginBottom: Spacing.md }}>
            <ThemedText type="h3">배정 요청</ThemedText>
          </View>
        </>
      }
      renderItem={({ item }) => (
        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <ThemedText type="h4">{item.title}</ThemedText>
          <View style={styles.metaRow}>
            <Feather name="map-pin" size={14} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
              {item.departureArea} → {item.destinationSummary}
            </ThemedText>
          </View>
          <View style={styles.metaRow}>
            <Feather name="calendar" size={14} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
              {format(new Date(item.departureDate), "M월 d일 (EEE) HH:mm", { locale: ko })}
            </ThemedText>
          </View>
          <View style={styles.metaRow}>
            <Feather name="users" size={14} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
              {item.currentPassengers}/{item.minPassengers}명 모집
            </ThemedText>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              style={[styles.rejectButton, { borderColor: theme.border }]}
              onPress={() => rejectMutation.mutate(item.id)}
              disabled={rejectMutation.isPending || acceptMutation.isPending}
            >
              <ThemedText>거절</ThemedText>
            </Pressable>
            <Pressable
              style={[styles.acceptButton, { backgroundColor: theme.primary }]}
              onPress={() => acceptMutation.mutate(item.id)}
              disabled={rejectMutation.isPending || acceptMutation.isPending}
            >
              <ThemedText style={{ color: "#fff", fontWeight: "700" }}>수락</ThemedText>
            </Pressable>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.center}>
          <Feather name="inbox" size={42} color={theme.textSecondary} />
          <ThemedText style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
            현재 배정 요청이 없습니다
          </ThemedText>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 80 },
  summaryRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  summaryCard: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.sm,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  rejectButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 999,
    borderWidth: 1,
  },
  acceptButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 999,
  },
});