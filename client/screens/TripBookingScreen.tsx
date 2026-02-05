import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { bookingApi } from "@/lib/api";
import { RootStackParamList, TripData } from "@/navigation/RootStackNavigator";

type TripBookingRouteProp = RouteProp<RootStackParamList, "TripBooking">;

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

export default function TripBookingScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { user } = useUser();
  const route = useRoute<TripBookingRouteProp>();
  const navigation = useNavigation();

  const trip = route.params.trip;
  const [seats, setSeats] = useState(1);
  const [isBooking, setIsBooking] = useState(false);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
    const weekday = weekdays[date.getDay()];
    return `${month}월 ${day}일 (${weekday})`;
  };

  const handleBooking = async () => {
    if (!user) return;
    
    setIsBooking(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await bookingApi.create({
        tripId: trip.id,
        userId: user.id,
        userName: user.name,
        seats,
        totalPrice: trip.pricePerPerson * seats,
      });
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error("Failed to create booking:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsBooking(false);
    }
  };

  const seatsLeft = trip.maxPassengers - trip.currentPassengers;
  const progress = trip.currentPassengers / trip.minPassengers;
  const isConfirmed = trip.status === "confirmed";

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingBottom: insets.bottom + Spacing["3xl"],
        paddingHorizontal: Spacing.lg,
      }}
    >
      <Animated.View entering={FadeInDown.delay(100).springify()}>
        <Image
          source={{ uri: trip.thumbnail }}
          style={styles.heroImage}
          resizeMode="cover"
        />
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(150).springify()}
        style={[styles.heroCard, { backgroundColor: theme.backgroundDefault }]}
      >
        <View style={styles.routeHeader}>
          <View style={styles.routeInfo}>
            <View style={styles.locationPin}>
              <View
                style={[styles.pinDot, { backgroundColor: theme.primary }]}
              />
              <View
                style={[styles.pinLine, { backgroundColor: theme.border }]}
              />
              <View
                style={[styles.pinDot, { backgroundColor: Colors.light.error }]}
              />
            </View>
            <View style={styles.routeText}>
              <ThemedText type="h4">{trip.departure}</ThemedText>
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary, marginVertical: Spacing.xs }}
              >
                약 2~3시간 소요
              </ThemedText>
              <ThemedText type="h4">{trip.destination}</ThemedText>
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
                color: isConfirmed ? Colors.light.success : Colors.light.warning,
                fontWeight: "600",
              }}
            >
              {isConfirmed ? "출발 확정" : "모집중"}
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
                {formatDate(trip.departureDate)}
              </ThemedText>
            </View>
          </View>
          <View style={styles.infoItem}>
            <Feather name="user" size={20} color={theme.primary} />
            <View style={styles.infoText}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                기사님
              </ThemedText>
              <ThemedText type="body">{trip.driverName}</ThemedText>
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

      {seatsLeft > 0 ? (
        <Animated.View entering={FadeInDown.delay(400).springify()}>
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
      ) : (
        <Animated.View
          entering={FadeInDown.delay(400).springify()}
          style={[
            styles.fullCard,
            { backgroundColor: Colors.light.error + "10" },
          ]}
        >
          <Feather name="alert-circle" size={24} color={Colors.light.error} />
          <ThemedText
            type="body"
            style={{ color: Colors.light.error, marginLeft: Spacing.md }}
          >
            잔여 좌석이 없습니다
          </ThemedText>
        </Animated.View>
      )}
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  heroImage: {
    width: "100%",
    height: 180,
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
    flexDirection: "row",
    flex: 1,
  },
  locationPin: {
    alignItems: "center",
    marginRight: Spacing.md,
    paddingTop: 4,
  },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pinLine: {
    width: 2,
    height: 30,
    marginVertical: 4,
  },
  routeText: {
    flex: 1,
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
  fullCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
  },
});
