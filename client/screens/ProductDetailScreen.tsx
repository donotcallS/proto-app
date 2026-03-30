import React, { useState } from "react";
import { View, StyleSheet, Image, Pressable, ActivityIndicator } from "react-native";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

import { RootStackParamList } from "@/types/navigation";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { bookingApi, productApi } from "@/lib/api";
import { Product, TripAssignmentLog } from "@/types";

type RouteType = RouteProp<RootStackParamList, "ProductDetail">;

export default function ProductDetailScreen() {
  const route = useRoute<RouteType>();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [seats, setSeats] = useState(1);

  const { data: product, isLoading } = useQuery<Product | null>({
    queryKey: ["product", route.params.productId],
    queryFn: () => productApi.getById(route.params.productId),
  });

  const { data: logs } = useQuery<TripAssignmentLog[]>({
    queryKey: ["product-logs", route.params.productId],
    queryFn: () => productApi.getLogs(route.params.productId),
    enabled: !!user && user.role !== "traveler",
  });

  const bookingMutation = useMutation({
    mutationFn: async () => {
      if (!user || !product) throw new Error("예약 불가");
      return bookingApi.create({
        productId: product.id,
        userId: user.id,
        userName: user.name,
        seats,
        totalPrice: product.basePrice * seats,
      });
    },
    onSuccess: async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ["product", route.params.productId] });
      await queryClient.invalidateQueries({ queryKey: ["user-bookings", user?.id] });
      navigation.goBack();
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  if (isLoading || !product) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const seatsLeft = product.maxPassengers - product.currentPassengers;
  const progress = Math.min(product.currentPassengers / product.minPassengers, 1);

  const statusTextMap: Record<string, string> = {
    recruiting: "모집중",
    ready_for_assignment: "기사 배정 가능",
    assignment_pending: "기사 응답 대기",
    assigned: "기사 배정 완료",
    cancelled: "모집 실패",
    completed: "운행 완료",
  };

  const logTextMap: Record<string, string> = {
    assign_requested: "기사 배정 요청",
    assign_accepted: "기사 배정 수락",
    assign_rejected: "기사 배정 거절",
  };

  const isTraveler = user?.role === "traveler";
  const isCreator = user?.role === "creator";
  const bookingDisabled =
    !isTraveler ||
    product.status === "cancelled" ||
    product.status === "completed" ||
    seatsLeft <= 0;

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{ paddingBottom: isTraveler ? 120 : 40 }}
    >
      {product.thumbnail ? (
        <Image source={{ uri: product.thumbnail }} style={styles.heroImage} resizeMode="cover" />
      ) : null}

      <View style={{ padding: Spacing.lg }}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <ThemedText type="h2">{product.title}</ThemedText>
            {product.subtitle ? (
              <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: 4 }}>
                {product.subtitle}
              </ThemedText>
            ) : null}
          </View>
          <View style={[styles.statusBadge, { backgroundColor: theme.primary + "20" }]}>
            <ThemedText type="small" style={{ color: theme.primary, fontWeight: "700" }}>
              {statusTextMap[product.status] ?? product.status}
            </ThemedText>
          </View>
        </View>

        <View style={[styles.infoCard, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.infoRow}>
            <Feather name="map-pin" size={16} color={theme.textSecondary} />
            <ThemedText style={styles.infoText}>
              {product.departureArea} → {product.destinationSummary}
            </ThemedText>
          </View>
          <View style={styles.infoRow}>
            <Feather name="calendar" size={16} color={theme.textSecondary} />
            <ThemedText style={styles.infoText}>
              출발: {format(new Date(product.departureDate), "M월 d일 (EEE) HH:mm", { locale: ko })}
            </ThemedText>
          </View>
          <View style={styles.infoRow}>
            <Feather name="clock" size={16} color={theme.textSecondary} />
            <ThemedText style={styles.infoText}>
              모집 마감: {format(new Date(product.bookingDeadline), "M월 d일 (EEE) HH:mm", { locale: ko })}
            </ThemedText>
          </View>
          <View style={styles.infoRow}>
            <Feather name="user-check" size={16} color={theme.textSecondary} />
            <ThemedText style={styles.infoText}>
              최소 {product.minPassengers}명 / 최대 {product.maxPassengers}명
            </ThemedText>
          </View>
          <View style={styles.infoRow}>
            <Feather name="truck" size={16} color={theme.textSecondary} />
            <ThemedText style={styles.infoText}>
              {product.assignedDriverName
                ? `현재 기사: ${product.assignedDriverName}`
                : "기사 미배정"}
            </ThemedText>
          </View>
        </View>

        <View style={{ marginTop: Spacing.lg }}>
          <ThemedText type="h4" style={{ marginBottom: Spacing.sm }}>
            모집 현황
          </ThemedText>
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
          <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: Spacing.sm }}>
            {product.currentPassengers}/{product.minPassengers}명 모집 · 잔여 {seatsLeft}석
          </ThemedText>
        </View>

        {isCreator && product.status === "ready_for_assignment" ? (
          <Pressable
            style={[styles.assignCard, { backgroundColor: theme.backgroundDefault, borderColor: theme.primary }]}
            onPress={() => (navigation as any).navigate("AssignDriver", { productId: product.id })}
          >
            <View style={{ flex: 1 }}>
              <ThemedText type="h4">기사 배정 요청하기</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 4 }}>
                최소 인원 충족 상품입니다. 기사에게 배정 요청을 보냅니다.
              </ThemedText>
            </View>
            <Feather name="chevron-right" size={20} color={theme.primary} />
          </Pressable>
        ) : null}

        {isCreator && product.status === "assignment_pending" ? (
          <View style={[styles.assignCard, { backgroundColor: theme.backgroundDefault, borderColor: Colors.light.warning }]}>
            <View style={{ flex: 1 }}>
              <ThemedText type="h4">기사 응답 대기 중</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 4 }}>
                요청 기사: {product.assignedDriverName || "-"}
              </ThemedText>
            </View>
          </View>
        ) : null}

        {isCreator && product.status === "assigned" ? (
          <View style={[styles.assignCard, { backgroundColor: theme.backgroundDefault, borderColor: Colors.light.success }]}>
            <View style={{ flex: 1 }}>
              <ThemedText type="h4">기사 배정 완료</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 4 }}>
                배정 기사: {product.assignedDriverName || "-"}
              </ThemedText>
            </View>
          </View>
        ) : null}

        {!isTraveler && logs && logs.length > 0 ? (
          <View style={{ marginTop: Spacing.xl }}>
            <ThemedText type="h4" style={{ marginBottom: Spacing.md }}>
              배정 이력
            </ThemedText>
            {logs.map((log) => (
              <View
                key={log.id}
                style={[styles.logRow, { backgroundColor: theme.backgroundDefault }]}
              >
                <ThemedText type="body">{logTextMap[log.action] ?? log.action}</ThemedText>
                <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 4 }}>
                  {log.targetDriverName ? `${log.targetDriverName} · ` : ""}
                  {format(new Date(log.createdAt), "M월 d일 HH:mm", { locale: ko })}
                </ThemedText>
              </View>
            ))}
          </View>
        ) : null}

        {product.description ? (
          <View style={{ marginTop: Spacing.xl }}>
            <ThemedText type="h4" style={{ marginBottom: Spacing.sm }}>
              상품 소개
            </ThemedText>
            <ThemedText type="body" style={{ lineHeight: 24 }}>
              {product.description.replace(/<[^>]*>/g, "")}
            </ThemedText>
          </View>
        ) : null}

        {product.stops && product.stops.length > 0 ? (
          <View style={{ marginTop: Spacing.xl }}>
            <ThemedText type="h4" style={{ marginBottom: Spacing.md }}>
              코스
            </ThemedText>
            {product.stops.map((stop, index) => (
              <View key={stop.id || index} style={styles.stopRow}>
                <View style={[styles.stopDot, { backgroundColor: theme.primary }]}>
                  <ThemedText style={styles.stopDotText}>{index + 1}</ThemedText>
                </View>
                <ThemedText style={{ flex: 1 }}>{stop.name}</ThemedText>
              </View>
            ))}
          </View>
        ) : null}

        {isTraveler ? (
          <View style={{ marginTop: Spacing["2xl"] }}>
            <ThemedText type="h4" style={{ marginBottom: Spacing.md }}>
              예약 인원
            </ThemedText>
            <View style={styles.seatSelector}>
              <Pressable
                style={[styles.seatButton, { backgroundColor: theme.backgroundDefault }]}
                onPress={() => setSeats((prev) => Math.max(1, prev - 1))}
              >
                <Feather name="minus" size={18} color={theme.text} />
              </Pressable>
              <ThemedText type="h3" style={{ marginHorizontal: Spacing.xl }}>
                {seats}
              </ThemedText>
              <Pressable
                style={[styles.seatButton, { backgroundColor: theme.backgroundDefault }]}
                onPress={() => setSeats((prev) => Math.min(seatsLeft, prev + 1))}
              >
                <Feather name="plus" size={18} color={theme.text} />
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      {isTraveler ? (
        <View style={[styles.bottomBar, { backgroundColor: theme.backgroundDefault }]}>
          <View>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              총 결제 금액
            </ThemedText>
            <ThemedText type="h3" style={{ color: theme.primary }}>
              {(product.basePrice * seats).toLocaleString()}원
            </ThemedText>
          </View>
          <Button onPress={() => bookingMutation.mutate()} disabled={bookingDisabled || bookingMutation.isPending}>
            {bookingMutation.isPending ? "예약 중..." : "예약하기"}
          </Button>
        </View>
      ) : null}
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroImage: { width: "100%", height: 220 },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  infoCard: {
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoText: {
    marginLeft: Spacing.sm,
    flex: 1,
  },
  progressBar: {
    height: 10,
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
  assignCard: {
    marginTop: Spacing.xl,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  logRow: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  stopDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  stopDotText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  seatSelector: {
    flexDirection: "row",
    alignItems: "center",
  },
  seatButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#ddd",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});