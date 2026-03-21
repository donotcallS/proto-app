import React from "react";
import {
  View,
  FlatList,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { RouteProp, useRoute } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { bookingApi } from "@/lib/api";
import { Booking } from "@/types";
import { RootStackParamList } from "@/types/navigation";

type RouteType = RouteProp<RootStackParamList, 'DriverPassengers'>;

function PassengerRow({ booking, index }: { booking: Booking; index: number }) {
  const { theme } = useTheme();
  const statusColor = booking.status === 'confirmed' ? Colors.light.success
    : booking.status === 'cancelled' ? Colors.light.error
    : Colors.light.warning;
  const statusLabel = booking.status === 'confirmed' ? '확정'
    : booking.status === 'cancelled' ? '취소'
    : '대기';

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <View style={[styles.row, { backgroundColor: theme.backgroundDefault }]}>
        <View style={[styles.avatar, { backgroundColor: theme.primary + "20" }]}>
          <ThemedText type="body" style={{ color: theme.primary, fontWeight: '700' }}>
            {booking.userName.charAt(0)}
          </ThemedText>
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText type="body" style={{ fontWeight: '600' }}>{booking.userName}</ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {booking.seats}석 · {booking.totalPrice.toLocaleString()}원
          </ThemedText>
          {booking.userPhone ? (
            <ThemedText type="small" style={{ color: theme.primary, marginTop: 2 }}>
              {booking.userPhone}
            </ThemedText>
          ) : (
            <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 2 }}>
              연락처 미등록
            </ThemedText>
          )}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + "18" }]}>
          <ThemedText type="small" style={{ color: statusColor, fontWeight: '600' }}>{statusLabel}</ThemedText>
        </View>
      </View>
    </Animated.View>
  );
}

export default function DriverPassengersScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const route = useRoute<RouteType>();
  const { tripId } = route.params;

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['/api/bookings/trip', tripId],
    queryFn: () => bookingApi.getByTrip(tripId),
  });

  const confirmed = bookings.filter(b => b.status === 'confirmed');
  const totalSeats = confirmed.reduce((s, b) => s + b.seats, 0);
  const totalIncome = confirmed.reduce((s, b) => s + b.totalPrice, 0);

  return (
    <ThemedView style={{ flex: 1 }}>
      <View style={[styles.summaryCard, {
        backgroundColor: theme.primary,
        paddingTop: headerHeight + Spacing.lg,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.xl,
      }]}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <ThemedText style={{ fontSize: 28, fontWeight: '700', color: '#fff' }}>{confirmed.length}</ThemedText>
            <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.8)' }}>예약 인원</ThemedText>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <ThemedText style={{ fontSize: 28, fontWeight: '700', color: '#fff' }}>{totalSeats}</ThemedText>
            <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.8)' }}>총 좌석</ThemedText>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <ThemedText style={{ fontSize: 18, fontWeight: '700', color: '#fff' }}>{totalIncome.toLocaleString()}</ThemedText>
            <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.8)' }}>예상 수입(원)</ThemedText>
          </View>
        </View>
      </View>

      <FlatList
        data={bookings}
        keyExtractor={item => item.id}
        contentContainerStyle={{
          paddingTop: Spacing.lg,
          paddingBottom: insets.bottom + Spacing["2xl"],
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        renderItem={({ item, index }) => (
          <PassengerRow booking={item} index={index} />
        )}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.empty}>
              <Feather name="users" size={48} color={theme.textSecondary} />
              <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.lg }}>
                아직 예약한 탑승객이 없습니다
              </ThemedText>
            </View>
          ) : null
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  summaryCard: {},
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 80,
  },
});
