import React from "react";
import { View, StyleSheet, Pressable, FlatList, ActivityIndicator, Image } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

import { useUser } from "@/context/UserContext";
import { useTheme } from "@/hooks/useTheme";
import { productApi } from "@/lib/api";
import { Product } from "@/types";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

export default function CreatorMyProductsScreen() {
  const { user } = useUser();
  const { theme } = useTheme();
  const navigation = useNavigation();

  const { data, isLoading } = useQuery<Product[]>({
    queryKey: ["creator-products", user?.id],
    queryFn: () => productApi.getByCreator(user!.id),
    enabled: !!user?.id,
  });

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const products = data ?? [];

  if (products.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot, padding: Spacing.xl }]}>
        <Feather name="package" size={56} color={theme.textSecondary} />
        <ThemedText type="h4" style={{ marginTop: Spacing.lg }}>등록된 상품이 없습니다</ThemedText>
        <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.sm, textAlign: "center" }}>
          추천 코스를 기반으로 상품을 먼저 등록해보세요.
        </ThemedText>
        <Pressable
          style={[styles.primaryButton, { backgroundColor: theme.primary }]}
          onPress={() => (navigation as any).navigate("CreateTripTab")}
        >
          <ThemedText style={{ color: "#fff", fontWeight: "700" }}>상품 등록하기</ThemedText>
        </Pressable>
      </View>
    );
  }

  const statusTextMap: Record<string, string> = {
    recruiting: "모집중",
    ready_for_assignment: "기사 배정 가능",
    assignment_pending: "기사 응답 대기",
    assigned: "기사 배정 완료",
    cancelled: "모집 실패",
    completed: "완료",
  };

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 120 }}
      data={products}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => {
        const progress = Math.min(item.currentPassengers / item.minPassengers, 1);

        const statusColor =
          item.status === "assigned"
            ? Colors.light.success
            : item.status === "assignment_pending"
            ? "#F59E0B"
            : item.status === "ready_for_assignment"
            ? theme.primary
            : item.status === "cancelled"
            ? Colors.light.error
            : Colors.light.warning;

        return (
          <Pressable
            onPress={() => (navigation as any).navigate("ProductDetail", { productId: item.id })}
            style={[styles.card, { backgroundColor: theme.backgroundDefault }]}
          >
            {item.thumbnail ? (
              <Image source={{ uri: item.thumbnail }} style={styles.thumbnail} resizeMode="cover" />
            ) : null}

            <View style={styles.cardBody}>
              <View style={styles.headerRow}>
                <ThemedText type="h4" style={{ flex: 1 }}>{item.title}</ThemedText>
                <View style={[styles.statusBadge, { backgroundColor: statusColor + "20" }]}>
                  <ThemedText type="small" style={{ color: statusColor, fontWeight: "700" }}>
                    {statusTextMap[item.status] ?? item.status}
                  </ThemedText>
                </View>
              </View>

              <View style={styles.metaRow}>
                <Feather name="calendar" size={14} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
                  출발 {format(new Date(item.departureDate), "M월 d일 (EEE)", { locale: ko })}
                </ThemedText>
              </View>

              <View style={styles.metaRow}>
                <Feather name="clock" size={14} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
                  모집 마감 {format(new Date(item.bookingDeadline), "M월 d일 (EEE)", { locale: ko })}
                </ThemedText>
              </View>

              <View style={styles.metaRow}>
                <Feather name="map-pin" size={14} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
                  {item.departureArea} → {item.destinationSummary}
                </ThemedText>
              </View>

              {item.assignedDriverName ? (
                <View style={styles.metaRow}>
                  <Feather name="truck" size={14} color={theme.textSecondary} />
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
                    기사: {item.assignedDriverName}
                  </ThemedText>
                </View>
              ) : null}

              <View style={{ marginTop: Spacing.md }}>
                <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${progress * 100}%`,
                        backgroundColor: progress >= 1 ? Colors.light.success : theme.primary,
                      },
                    ]}
                  />
                </View>
                <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 6 }}>
                  {item.currentPassengers}/{item.minPassengers}명 모집 · 최대 {item.maxPassengers}명
                </ThemedText>
              </View>

              <View style={styles.footerRow}>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  1인 가격
                </ThemedText>
                <ThemedText type="h4" style={{ color: theme.primary }}>
                  {item.basePrice.toLocaleString()}원
                </ThemedText>
              </View>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  primaryButton: {
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: 999,
  },
  card: {
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
    overflow: "hidden",
  },
  thumbnail: { width: "100%", height: 160 },
  cardBody: { padding: Spacing.lg },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.sm,
  },
  progressBar: {
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
  },
  footerRow: {
    marginTop: Spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});