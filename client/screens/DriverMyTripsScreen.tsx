import React from "react";
import { View, StyleSheet, Pressable, FlatList, ActivityIndicator } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { useUser } from "@/context/UserContext";
import { useTheme } from "@/hooks/useTheme";
import { tripApi } from "@/lib/api";
import { Trip } from "@/types";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";

export default function DriverMyTripsScreen() {
  const { user } = useUser();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<Trip[]>({
    queryKey: ["driver-trips", user?.id],
    queryFn: () => tripApi.getByDriver(user!.id),
    enabled: !!user?.id,
  });

  const completeMutation = useMutation({
    mutationFn: (tripId: string) => tripApi.updateStatus(tripId, "completed"),
    onSuccess: async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ["driver-trips", user?.id] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const trips = data ?? [];

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 120 }}
      data={trips}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.headerRow}>
            <ThemedText type="h4" style={{ flex: 1 }}>{item.destination}</ThemedText>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    item.status === "completed"
                      ? "#16A34A20"
                      : item.status === "confirmed"
                      ? theme.primary + "20"
                      : "#F59E0B20",
                },
              ]}
            >
              <ThemedText
                type="small"
                style={{
                  color:
                    item.status === "completed"
                      ? "#16A34A"
                      : item.status === "confirmed"
                      ? theme.primary
                      : "#F59E0B",
                  fontWeight: "700",
                }}
              >
                {item.status === "completed"
                  ? "완료"
                  : item.status === "confirmed"
                  ? "확정"
                  : item.status === "cancelled"
                  ? "취소"
                  : "모집중"}
              </ThemedText>
            </View>
          </View>

          <View style={styles.metaRow}>
            <Feather name="map-pin" size={14} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
              {item.departure} → {item.destination}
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
              {item.currentPassengers}명 탑승 · 1인 {item.pricePerPerson.toLocaleString()}원
            </ThemedText>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              style={[styles.secondaryButton, { borderColor: theme.border }]}
              onPress={() =>
                (navigation as any).navigate("DriverPassengers", {
                  tripId: item.id,
                  tripName: item.destination,
                })
              }
            >
              <ThemedText>탑승자 명단</ThemedText>
            </Pressable>

            {item.status !== "completed" && item.status !== "cancelled" ? (
              <Pressable
                style={[styles.primaryButton, { backgroundColor: theme.primary }]}
                onPress={() => completeMutation.mutate(item.id)}
                disabled={completeMutation.isPending}
              >
                <ThemedText style={{ color: "#fff", fontWeight: "700" }}>
                  운행 완료
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.center}>
          <Feather name="truck" size={42} color={theme.textSecondary} />
          <ThemedText style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
            배정된 운행이 없습니다
          </ThemedText>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 80 },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: "flex-start",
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
  secondaryButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 999,
    borderWidth: 1,
  },
  primaryButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 999,
  },
});