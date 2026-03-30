import React from "react";
import { View, FlatList, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";

import { RootStackParamList } from "@/types/navigation";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";
import { productApi, userApi } from "@/lib/api";
import { User } from "@/types";

type RouteType = RouteProp<RootStackParamList, "AssignDriver">;

export default function AssignDriverScreen() {
  const route = useRoute<RouteType>();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { user } = useUser();
  const queryClient = useQueryClient();

  const { data: drivers, isLoading } = useQuery<User[]>({
    queryKey: ["drivers"],
    queryFn: () => userApi.getDrivers(),
  });

  const assignMutation = useMutation({
    mutationFn: async (driverId: string) => {
      return productApi.assignDriver(route.params.productId, driverId, user?.id, user?.name);
    },
    onSuccess: async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ["product", route.params.productId] });
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      await queryClient.invalidateQueries({ queryKey: ["creator-products"] });
      await queryClient.invalidateQueries({ queryKey: ["driver-assigned-products"] });
      navigation.goBack();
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

  const list = drivers ?? [];

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 120 }}
      data={list}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <Pressable
          style={[styles.card, { backgroundColor: theme.backgroundDefault }]}
          onPress={() => assignMutation.mutate(item.id)}
          disabled={assignMutation.isPending}
        >
          <View style={styles.left}>
            <View style={[styles.avatar, { backgroundColor: theme.primary + "20" }]}>
              <Feather name="user" size={18} color={theme.primary} />
            </View>
            <View>
              <ThemedText type="h4">{item.name}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 4 }}>
                @{item.username}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 2 }}>
                {item.phone || "연락처 없음"}
              </ThemedText>
            </View>
          </View>

          <View style={[styles.assignButton, { backgroundColor: theme.primary }]}>
            <ThemedText style={{ color: "#fff", fontWeight: "700" }}>
              {assignMutation.isPending ? "요청 중..." : "요청"}
            </ThemedText>
          </View>
        </Pressable>
      )}
      ListEmptyComponent={
        <View style={styles.center}>
          <Feather name="users" size={42} color={theme.textSecondary} />
          <ThemedText style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
            배정 가능한 기사가 없습니다
          </ThemedText>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: Spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  assignButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 999,
  },
});