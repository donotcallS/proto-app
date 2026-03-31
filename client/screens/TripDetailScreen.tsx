import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Image,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { Trip, Booking, TripStop } from "@/types";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { apiRequest } from "@/lib/query-client";

type TripDetailRouteProp = RouteProp<RootStackParamList, "TripDetail">;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function SeatSelector({
  value,
  onChange,
  max,
}: {
  value: number;
  onChange: (v: number) => void;
  max: number;
}) {
  const { theme } = useTheme();

  const handleDecrease = () => {
    if (value > 1) {
      onChange(value - 1);
      Haptics.selectionAsync();
    }
  };

  const handleIncrease = () => {
    if (value < max) {
      onChange(value + 1);
      Haptics.selectionAsync();
    }
  };

  return (
    <View style={styles.seatSelector}>
      <Pressable
        style={[
          styles.seatButton,
          {
            backgroundColor: value <= 1 ? theme.border : theme.primary,
          },
        ]}
        onPress={handleDecrease}
        disabled={value <= 1}
      >
        <Feather name="minus" size={20} color="#FFFFFF" />
      </Pressable>
      <View style={styles.seatCount}>
        <ThemedText type="h2">{value}</ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          명
        </ThemedText>
      </View>
      <Pressable
        style={[
          styles.seatButton,
          {
            backgroundColor: value >= max ? theme.border : theme.primary,
          },
        ]}
        onPress={handleIncrease}
        disabled={value >= max}
      >
        <Feather name="plus" size={20} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

function StopsTimeline({ stops, theme }: { stops: TripStop[]; theme: any }) {
  return (
    <View style={styles.timelineContainer}>
      {stops.map((stop, index) => (
        <View key={stop.id || `${stop.stopOrder}-${index}`} style={styles.timelineItem}>
          <View style={styles.timelineLeft}>
            <View style={[styles.timelineDot, { backgroundColor: theme.primary }]}>
              <ThemedText style={styles.timelineDotText}>{stop.stopOrder}</ThemedText>
            </View>
            {index < stops.length - 1 ? (
              <View style={[styles.timelineLine, { backgroundColor: theme.primary + "30" }]} />
            ) : null}
          </View>
          <View style={[styles.timelineContent, { backgroundColor: theme.backgroundRoot }]}>
            <ThemedText type="h4" style={{ marginBottom: Spacing.xs }}>
              {stop.name}
            </ThemedText>
            {stop.thumbnail ? (
              <Image
                source={{ uri: stop.thumbnail }}
                style={styles.subCourseImage}
                resizeMode="cover"
              />
            ) : null}
            {stop.description ? (
              <ThemedText
                type="body"
                style={{ color: theme.textSecondary, lineHeight: 22, marginTop: Spacing.sm }}
                numberOfLines={4}
              >
                {stop.description.replace(/<[^>]*>/g, "")}
              </ThemedText>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

export default function TripDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { user } = useUser();
  const route = useRoute<TripDetailRouteProp>();
  const navigation = useNavigation();
  const queryClient = useQueryClient();

  const [seats, setSeats] = useState(1);

  const { data: tripData, isLoading: tripLoading } = useQuery<{ success: boolean; data: Trip }>({
    queryKey: ["/api/trips", route.params.tripId],
  });

  const { data: bookingsData } = useQuery<{ success: boolean; data: Booking[] }>({
    queryKey: ["/api/bookings/user", user?.id],
    enabled: !!user,
  });

  const trip = tripData?.data;
  const existingBooking = bookingsData?.data?.find(
    (b) => b.tripId === route.params.tripId && b.status === "confirmed"
  );

  const bookMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/bookings", {
        tripId: trip!.id,
        userId: user!.id,
        userName: user!.name,
        seats,
        totalPrice: trip!.pricePerPerson * seats,
      });
      return res.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/trips", route.params.tripId] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings/user", user?.id] });
      navigation.goBack();
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/bookings/${existingBooking!.id}/cancel`);
      return res.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/trips", route.params.tripId] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings/user", user?.id] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const handleBooking = () => {
    if (!trip || !user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    bookMutation.mutate();
  };

  const handleCancelBooking = () => {
    if (!existingBooking) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    cancelMutation.mutate();
  };

  if (tripLoading || !trip) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: theme.backgroundRoot },
        ]}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const seatsLeft = trip.maxPassengers - trip.currentPassengers;
  const progress = trip.currentPassengers / trip.minPassengers;
  const isConfirmed = trip.status === "confirmed";
  const isPendingDriver = trip.status === "confirmed_pending_driver";
  const isOwnTrip = user?.id === trip.driverId;
  const isBooking = bookMutation.isPending || cancelMutation.isPending;
  const hasStops = trip.stops && trip.stops.length > 0;

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingBottom: insets.bottom + Spacing["3xl"],
        paddingHorizontal: Spacing.lg,
      }}
    >
      {trip.thumbnail ? (
        <Animated.View entering={FadeInDown.delay(50).springify()}>
          <Image
            source={{ uri: trip.thumbnail }}
            style={styles.heroImage}
            resizeMode="cover"
          />
        </Animated.View>
      ) : null}

      <Animated.View
        entering={FadeInDown.delay(100).springify()}
        style={[styles.heroCard, { backgroundColor: theme.backgroundDefault }]}
      >
        <View style={styles.routeHeader}>
          <View style={styles.routeInfo}>
            <View style={styles.routeStopRow}>
              <View style={[styles.pinDot, { backgroundColor: theme.primary }]} />
              <ThemedText type="h4" style={{ flex: 1 }}>{trip.departure}</ThemedText>
            </View>
            {trip.stops && trip.stops.length > 0 ? (
              trip.stops.map((stop) => (
                <React.Fragment key={stop.id || stop.stopOrder}>
                  <View style={[styles.pinLine, { backgroundColor: theme.border }]} />
                  <View style={styles.routeStopRow}>
                    <View style={[styles.pinDot, { backgroundColor: theme.textSecondary, opacity: 0.6 }]} />
                    <ThemedText type="body" style={{ flex: 1, color: theme.textSecondary }}>
                      {stop.name}
                    </ThemedText>
                  </View>
                </React.Fragment>
              ))
            ) : null}
            <View style={[styles.pinLine, { backgroundColor: theme.border }]} />
            <View style={styles.routeStopRow}>
              <View style={[styles.pinDot, { backgroundColor: Colors.light.error }]} />
              <ThemedText type="h4" style={{ flex: 1 }}>{trip.destination}</ThemedText>
            </View>
          </View>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isConfirmed
                  ? Colors.light.success + "20"
                  : Colors.light.warning + "20",
              },
            ]}
          >
            <ThemedText
              type="small"
              style={{
                color: isConfirmed
                  ? Colors.light.success
                  : isPendingDriver
                    ? "#8E44AD"
                    : Colors.light.warning,
                fontWeight: "600",
              }}
            >
              {isConfirmed ? "출발 확정" : isPendingDriver ? "기사 배정 대기" : "모집중"}
            </ThemedText>
          </View>
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(200).springify()}
        style={[styles.infoCard, { backgroundColor: theme.backgroundDefault }]}
      >
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Feather name="calendar" size={20} color={theme.primary} />
            <View style={styles.infoText}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                출발일
              </ThemedText>
              <ThemedText type="body">
                {format(new Date(trip.departureDate), "M월 d일 (EEE)", {
                  locale: ko,
                })}
              </ThemedText>
            </View>
          </View>
          <View style={styles.infoItem}>
            <Feather name="user" size={20} color={theme.primary} />
            <View style={styles.infoText}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                기사님
              </ThemedText>
              <ThemedText type="body">
                {trip.driverName || "아직 배정되지 않음"}
              </ThemedText>
            </View>
          </View>
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(300).springify()}
        style={[styles.seatsCard, { backgroundColor: theme.backgroundDefault }]}
      >
        <ThemedText type="h4" style={styles.cardTitle}>
          예약 현황
        </ThemedText>
        <View style={styles.seatsProgress}>
          <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(progress * 100, 100)}%`,
                  backgroundColor:
                    progress >= 1 ? Colors.light.success : theme.primary,
                },
              ]}
            />
          </View>
          <View style={styles.seatsInfo}>
            <ThemedText type="body">
              현재{" "}
              <ThemedText type="h4" style={{ color: theme.primary }}>
                {trip.currentPassengers}
              </ThemedText>
              명 예약
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              최소 {trip.minPassengers}명 / 최대 {trip.maxPassengers}명
            </ThemedText>
          </View>
        </View>
        {progress < 1 ? (
          <View
            style={[
              styles.noticeBox,
              { backgroundColor: Colors.light.warning + "15" },
            ]}
          >
            <Feather name="info" size={16} color={Colors.light.warning} />
            <ThemedText
              type="small"
              style={{ color: Colors.light.warning, marginLeft: Spacing.sm }}
            >
              {trip.minPassengers - trip.currentPassengers}명 더 모이면 운행이
              확정됩니다
            </ThemedText>
          </View>
        ) : null}
      </Animated.View>

      {trip.description ? (
        <Animated.View
          entering={FadeInDown.delay(400).springify()}
          style={[
            styles.descCard,
            { backgroundColor: theme.backgroundDefault },
          ]}
        >
          <ThemedText type="h4" style={styles.cardTitle}>
            여행 정보
          </ThemedText>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            {trip.description}
          </ThemedText>
        </Animated.View>
      ) : null}

      {hasStops ? (
        <Animated.View
          entering={FadeInDown.delay(450).springify()}
          style={[
            styles.subCoursesCard,
            { backgroundColor: theme.backgroundDefault },
          ]}
        >
          <View style={styles.subCoursesHeader}>
            <Feather name="navigation" size={20} color={theme.primary} />
            <ThemedText type="h4" style={{ marginLeft: Spacing.sm }}>
              세부 일정
            </ThemedText>
          </View>
          <ThemedText
            type="small"
            style={{ color: theme.textSecondary, marginBottom: Spacing.lg }}
          >
            총 {trip.stops!.length}개 코스
          </ThemedText>
          <StopsTimeline stops={trip.stops!} theme={theme} />
        </Animated.View>
      ) : null}

      {existingBooking ? (
        <Animated.View
          entering={FadeInDown.delay(500).springify()}
          style={[
            styles.bookingCard,
            { backgroundColor: Colors.light.success + "10" },
          ]}
        >
          <View style={styles.bookingInfo}>
            <Feather name="check-circle" size={24} color={Colors.light.success} />
            <View style={styles.bookingText}>
              <ThemedText type="h4">예약 완료</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {existingBooking.seats}명 | {existingBooking.totalPrice.toLocaleString()}원
              </ThemedText>
            </View>
          </View>
          <Pressable
            style={[styles.cancelButton, { borderColor: Colors.light.error }]}
            onPress={handleCancelBooking}
            disabled={isBooking}
          >
            <ThemedText type="small" style={{ color: Colors.light.error }}>
              예약 취소
            </ThemedText>
          </Pressable>
        </Animated.View>
      ) : !isOwnTrip && seatsLeft > 0 ? (
        <Animated.View entering={FadeInDown.delay(500).springify()}>
          <View
            style={[
              styles.bookingSection,
              { backgroundColor: theme.backgroundDefault },
            ]}
          >
            <View style={styles.bookingSectionHeader}>
              <ThemedText type="h4">좌석 선택</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                잔여 {seatsLeft}석
              </ThemedText>
            </View>
            <SeatSelector
              value={seats}
              onChange={setSeats}
              max={Math.min(seatsLeft, 10)}
            />
            <View style={styles.priceRow}>
              <ThemedText type="body">결제 금액</ThemedText>
              <ThemedText type="h2" style={{ color: theme.primary }}>
                {(trip.pricePerPerson * seats).toLocaleString()}원
              </ThemedText>
            </View>
            <Button onPress={handleBooking} disabled={isBooking}>
              {isBooking ? "예약 중..." : "예약하기"}
            </Button>
          </View>
        </Animated.View>
      ) : null}

      {isOwnTrip ? (
        <Animated.View
          entering={FadeInDown.delay(500).springify()}
          style={[
            styles.ownerCard,
            { backgroundColor: theme.primary + "10" },
          ]}
        >
          <Feather name="truck" size={24} color={theme.primary} />
          <ThemedText
            type="body"
            style={{ color: theme.primary, marginLeft: Spacing.md }}
          >
            내가 등록한 운행입니다
          </ThemedText>
        </Animated.View>
      ) : null}
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  heroImage: {
    width: "100%",
    height: 200,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    backgroundColor: "#E0E0E0",
  },
  heroCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  routeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  routeInfo: {
    flex: 1,
  },
  routeStopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    flexShrink: 0,
  },
  pinLine: {
    width: 2,
    height: 16,
    marginLeft: 4,
    marginVertical: 2,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
    alignSelf: "flex-start",
  },
  infoCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    gap: Spacing.xl,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoText: {
    marginLeft: Spacing.sm,
  },
  seatsCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardTitle: {
    marginBottom: Spacing.md,
  },
  seatsProgress: {
    marginBottom: Spacing.md,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: Spacing.sm,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  seatsInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  descCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  subCoursesCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  subCoursesHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  timelineContainer: {
    paddingLeft: 4,
  },
  timelineItem: {
    flexDirection: "row",
    minHeight: 80,
  },
  timelineLeft: {
    alignItems: "center",
    width: 32,
    marginRight: Spacing.md,
  },
  timelineDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineDotText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  subCourseImage: {
    width: "100%",
    height: 140,
    borderRadius: BorderRadius.sm,
    backgroundColor: "#E0E0E0",
  },
  bookingCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  bookingInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  bookingText: {
    marginLeft: Spacing.md,
  },
  cancelButton: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  bookingSection: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  bookingSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  seatSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  seatButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  seatCount: {
    flexDirection: "row",
    alignItems: "baseline",
    marginHorizontal: Spacing["3xl"],
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  ownerCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
  },
});
