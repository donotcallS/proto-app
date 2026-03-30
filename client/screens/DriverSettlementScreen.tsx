import React, { useMemo, useState } from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { ko } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { useUser } from "@/context/UserContext";
import { useTheme } from "@/hooks/useTheme";
import { settlementApi } from "@/lib/api";
import { Settlement, SettlementItem } from "@/types";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";

function SettlementCard({ settlement }: { settlement: Settlement }) {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const { data: items, isLoading } = useQuery<SettlementItem[]>({
    queryKey: ["settlement-items", settlement.id],
    queryFn: () => settlementApi.getItems(settlement.id),
    enabled: expanded,
  });

  return (
    <Pressable
      onPress={() => setExpanded((prev) => !prev)}
      style={[styles.card, { backgroundColor: theme.backgroundDefault }]}
    >
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <ThemedText type="h4">
            {format(new Date(settlement.periodStart), "yyyy.MM.dd")} ~{" "}
            {format(new Date(settlement.periodEnd), "yyyy.MM.dd")}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 4 }}>
            운행 {settlement.tripCount}건 · 수수료 {settlement.platformFeeRate}%
          </ThemedText>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                settlement.status === "paid" ? "#16A34A20" : theme.primary + "20",
            },
          ]}
        >
          <ThemedText
            type="small"
            style={{
              color: settlement.status === "paid" ? "#16A34A" : theme.primary,
              fontWeight: "700",
            }}
          >
            {settlement.status === "paid" ? "지급완료" : "정산대기"}
          </ThemedText>
        </View>
      </View>

      <View style={styles.moneyRow}>
        <View style={styles.moneyItem}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>총 매출</ThemedText>
          <ThemedText type="body" style={{ marginTop: 4 }}>
            {settlement.grossAmount.toLocaleString()}원
          </ThemedText>
        </View>
        <View style={styles.moneyItem}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>플랫폼 수수료</ThemedText>
          <ThemedText type="body" style={{ marginTop: 4 }}>
            {settlement.platformFeeAmount.toLocaleString()}원
          </ThemedText>
        </View>
        <View style={styles.moneyItem}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>실수령액</ThemedText>
          <ThemedText type="body" style={{ marginTop: 4, color: theme.primary, fontWeight: "700" }}>
            {settlement.netAmount.toLocaleString()}원
          </ThemedText>
        </View>
      </View>

      <View style={styles.expandRow}>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {expanded ? "항목 닫기" : "항목 보기"}
        </ThemedText>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={theme.textSecondary}
        />
      </View>

      {expanded ? (
        <View style={{ marginTop: Spacing.md }}>
          {isLoading ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : (
            (items ?? []).map((item) => (
              <View
                key={item.id}
                style={[styles.itemRow, { backgroundColor: theme.backgroundRoot }]}
              >
                <View style={{ flex: 1 }}>
                  <ThemedText type="body">{item.routeSummary}</ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 4 }}>
                    {format(new Date(item.tripDate), "M월 d일 (EEE)", { locale: ko })} ·
                    탑승 {item.passengers}명
                  </ThemedText>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    실수령
                  </ThemedText>
                  <ThemedText type="body" style={{ marginTop: 4, color: theme.primary, fontWeight: "700" }}>
                    {item.netAmount.toLocaleString()}원
                  </ThemedText>
                </View>
              </View>
            ))
          )}
        </View>
      ) : null}
    </Pressable>
  );
}

export default function DriverSettlementScreen() {
  const { user } = useUser();
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<Settlement[]>({
    queryKey: ["driver-settlements", user?.id],
    queryFn: () => settlementApi.getByDriver(user!.id),
    enabled: !!user?.id,
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const now = new Date();
      const periodStart = startOfMonth(now).toISOString();
      const periodEnd = endOfMonth(now).toISOString();
      return settlementApi.generate(user!.id, periodStart, periodEnd, 10);
    },
    onSuccess: async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ["driver-settlements", user?.id] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const settlements = data ?? [];

  const summary = useMemo(() => {
    return settlements.reduce(
      (acc, cur) => {
        acc.gross += cur.grossAmount;
        acc.fee += cur.platformFeeAmount;
        acc.net += cur.netAmount;
        return acc;
      },
      { gross: 0, fee: 0, net: 0 }
    );
  }, [settlements]);

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 120 }}
      data={settlements}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <>
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { backgroundColor: theme.backgroundDefault }]}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>누적 총매출</ThemedText>
              <ThemedText type="h3" style={{ marginTop: 6 }}>
                {summary.gross.toLocaleString()}원
              </ThemedText>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: theme.backgroundDefault }]}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>누적 실수령</ThemedText>
              <ThemedText type="h3" style={{ marginTop: 6, color: theme.primary }}>
                {summary.net.toLocaleString()}원
              </ThemedText>
            </View>
          </View>

          <Pressable
            style={[styles.generateButton, { backgroundColor: theme.primary }]}
            onPress={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
          >
            <Feather name="file-plus" size={18} color="#fff" />
            <ThemedText style={{ color: "#fff", fontWeight: "700", marginLeft: 8 }}>
              {generateMutation.isPending ? "정산 생성 중..." : "이번 달 정산 생성"}
            </ThemedText>
          </Pressable>

          <View style={{ marginTop: Spacing.xl, marginBottom: Spacing.md }}>
            <ThemedText type="h3">정산 내역</ThemedText>
          </View>
        </>
      }
      renderItem={({ item }) => <SettlementCard settlement={item} />}
      ListEmptyComponent={
        <View style={styles.center}>
          <Feather name="credit-card" size={42} color={theme.textSecondary} />
          <ThemedText style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
            아직 생성된 정산이 없습니다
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
  summaryRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  summaryCard: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  generateButton: {
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardHeader: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  moneyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.lg,
    gap: Spacing.sm,
  },
  moneyItem: {
    flex: 1,
  },
  expandRow: {
    marginTop: Spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemRow: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
});