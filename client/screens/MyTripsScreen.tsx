import React, { useState, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  Image,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  FadeInDown,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { Booking, Trip } from "@/types";
import { bookingApi, tripApi } from "@/lib/api";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type FilterType = "upcoming" | "past";

function BookingCard({
  booking,
  onPress,
  index,
}: {
  booking: Booking;
  onPress: () => void;
  index: number;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const getStatusColor = () => {
    switch (booking.status) {
      case "confirmed": return Colors.light.success;
      case "cancelled": return Colors.light.error;
      default: return Colors.light.warning;
    }
  };

  const getStatusText = () => {
    switch (booking.status) {
      case "confirmed": return "확정됨";
      case "cancelled": return "취소됨";
      default: return "대기중";
    }
  };

  const trip = booking.trip;
  if (!trip) return null;

  return (
    <Animated.View entering={FadeInDown.delay(index * 100).springify()}>
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => { scale.value = withSpring(0.98, { damping: 15 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 15 }); }}
        style={animatedStyle}
      >
        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor() + "20" }]}>
              <View style={[styles.statusDot, { backgroundColor: getStatusColor() }]} />
              <ThemedText type="small" style={{ color: getStatusColor(), fontWeight: "600" }}>
                {getStatusText()}
              </ThemedText>
            </View>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {format(new Date(booking.createdAt), "M월 d일 예약", { locale: ko })}
            </ThemedText>
          </View>

          <View style={styles.routeRow}>
            <ThemedText type="h4">{trip.departure}</ThemedText>
            <Feather name="arrow-right" size={18} color={theme.primary} style={{ marginHorizontal: Spacing.md }} />
            <ThemedText type="h4">{trip.destination}</ThemedText>
          </View>

          <View style={styles.detailsRow}>
            <View style={styles.detailItem}>
              <Feather name="calendar" size={14} color={theme.textSecondary} />
              <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
                {format(new Date(trip.departureDate), "M월 d일 (EEE)", { locale: ko })}
              </ThemedText>
            </View>
            <View style={styles.detailItem}>
              <Feather name="users" size={14} color={theme.textSecondary} />
              <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
                {booking.seats}명
              </ThemedText>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <ThemedText type="body" style={{ color: theme.textSecondary }}>결제 금액</ThemedText>
            <ThemedText type="h3" style={{ color: theme.primary }}>
              {booking.totalPrice.toLocaleString()}원
            </ThemedText>
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

function TripCard({
  trip,
  onPress,
  index,
}: {
  trip: Trip;
  onPress: () => void;
  index: number;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const getTripStatusColor = () => {
    switch (trip.status) {
      case "confirmed": return Colors.light.success;
      case "cancelled": return Colors.light.error;
      case "completed": return theme.textSecondary;
      default: return Colors.light.warning;
    }
  };

  const getTripStatusText = () => {
    switch (trip.status) {
      case "confirmed": return "확정됨";
      case "cancelled": return "취소됨";
      case "completed": return "완료됨";
      default: return "모집중";
    }
  };

  const progress = trip.minPassengers > 0
    ? Math.min(trip.currentPassengers / trip.minPassengers, 1)
    : 0;

  return (
    <Animated.View entering={FadeInDown.delay(index * 100).springify()}>
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => { scale.value = withSpring(0.98, { damping: 15 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 15 }); }}
        style={animatedStyle}
      >
        <View style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.statusBadge, { backgroundColor: getTripStatusColor() + "20" }]}>
              <View style={[styles.statusDot, { backgroundColor: getTripStatusColor() }]} />
              <ThemedText type="small" style={{ color: getTripStatusColor(), fontWeight: "600" }}>
                {getTripStatusText()}
              </ThemedText>
            </View>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {format(new Date(trip.departureDate), "M월 d일 (EEE)", { locale: ko })}
            </ThemedText>
          </View>

          <View style={styles.routeRow}>
            <ThemedText type="h4" numberOfLines={1} style={{ flex: 1 }}>
              {trip.departure}
            </ThemedText>
            <Feather name="arrow-right" size={18} color={theme.primary} style={{ marginHorizontal: Spacing.md }} />
            <ThemedText type="h4" numberOfLines={1} style={{ flex: 1 }}>
              {trip.destination}
            </ThemedText>
          </View>

          <View style={styles.detailsRow}>
            <View style={styles.detailItem}>
              <Feather name="users" size={14} color={theme.textSecondary} />
              <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
                {trip.currentPassengers}/{trip.maxPassengers}명
              </ThemedText>
            </View>
            <View style={styles.detailItem}>
              <Feather name="user-check" size={14} color={theme.textSecondary} />
              <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
                최소 {trip.minPassengers}명
              </ThemedText>
            </View>
          </View>

          <View style={styles.progressRow}>
            <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${progress * 100}%` as any,
                    backgroundColor: progress >= 1 ? Colors.light.success : theme.primary,
                  },
                ]}
              />
            </View>
            <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: Spacing.sm }}>
              {Math.round(progress * 100)}%
            </ThemedText>
          </View>

          <View style={styles.cardFooter}>
            <ThemedText type="body" style={{ color: theme.textSecondary }}>1인 요금</ThemedText>
            <ThemedText type="h3" style={{ color: theme.primary }}>
              {trip.pricePerPerson.toLocaleString()}원
            </ThemedText>
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

export default function MyTripsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useUser();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [driverTrips, setDriverTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>("upcoming");

  const isDriver = user?.isDriver ?? false;
  const tripLabel = isDriver ? "운행" : "여행";

  const loadData = async () => {
    if (!user) return;
    try {
      if (isDriver) {
        const trips = await tripApi.getByDriver(user.id);
        setDriverTrips(trips);
      } else {
        const userBookings = await bookingApi.getByUser(user.id);
        const allTrips = await tripApi.getAll();
        const tripMap = new Map(allTrips.map(t => [t.id, t]));
        const bookingsWithTrips = userBookings.map(b => ({
          ...b,
          trip: tripMap.get(b.tripId),
        }));
        setBookings(bookingsWithTrips);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [user, isDriver])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadData();
  };

  const now = new Date();

  const filteredItems = isDriver
    ? driverTrips.filter((trip) => {
        const tripDate = new Date(trip.departureDate);
        return filter === "upcoming"
          ? tripDate >= now && trip.status !== "cancelled"
          : tripDate < now || trip.status === "cancelled";
      })
    : bookings.filter((booking) => {
        if (!booking.trip) return false;
        const tripDate = new Date(booking.trip.departureDate);
        return filter === "upcoming"
          ? tripDate >= now && booking.status !== "cancelled"
          : tripDate < now || booking.status === "cancelled";
      });

  const renderHeader = () => (
    <View style={styles.filterContainer}>
      <Pressable
        style={[
          styles.filterButton,
          { backgroundColor: filter === "upcoming" ? theme.primary : theme.backgroundDefault },
        ]}
        onPress={() => { setFilter("upcoming"); Haptics.selectionAsync(); }}
      >
        <ThemedText style={[styles.filterText, { color: filter === "upcoming" ? "#FFFFFF" : theme.text }]}>
          예정된 {tripLabel}
        </ThemedText>
      </Pressable>
      <Pressable
        style={[
          styles.filterButton,
          { backgroundColor: filter === "past" ? theme.primary : theme.backgroundDefault },
        ]}
        onPress={() => { setFilter("past"); Haptics.selectionAsync(); }}
      >
        <ThemedText style={[styles.filterText, { color: filter === "past" ? "#FFFFFF" : theme.text }]}>
          지난 {tripLabel}
        </ThemedText>
      </Pressable>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Image
        source={require("../assets/images/empty-bookings.png")}
        style={styles.emptyImage}
        resizeMode="contain"
      />
      <ThemedText type="h4" style={styles.emptyTitle}>
        {filter === "upcoming" ? `예정된 ${tripLabel}이 없어요` : `지난 ${tripLabel}이 없어요`}
      </ThemedText>
      <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: "center" }}>
        {filter === "upcoming"
          ? isDriver
            ? "운행 등록 탭에서\n새 운행을 등록해보세요!"
            : "홈에서 마음에 드는 여행을\n예약해보세요!"
          : `${tripLabel} 기록이 이곳에 저장됩니다.`}
      </ThemedText>
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
        flexGrow: 1,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={filteredItems as any[]}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) =>
        isDriver ? (
          <TripCard
            trip={item as Trip}
            index={index}
            onPress={() => {
              Haptics.selectionAsync();
              navigation.navigate("TripDetail", { tripId: item.id });
            }}
          />
        ) : (
          <BookingCard
            booking={item as Booking}
            index={index}
            onPress={() => {
              Haptics.selectionAsync();
              if ((item as Booking).trip) {
                navigation.navigate("TripDetail", { tripId: (item as Booking).trip!.id });
              }
            }}
          />
        )
      }
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={isLoading ? null : renderEmpty}
      ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={theme.primary}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  filterContainer: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  filterButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  filterText: {
    fontSize: 14,
    fontWeight: "600",
  },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  detailsRow: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.md,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing["2xl"],
    paddingTop: Spacing["4xl"],
  },
  emptyImage: {
    width: 180,
    height: 180,
    marginBottom: Spacing["2xl"],
    opacity: 0.9,
  },
  emptyTitle: {
    marginBottom: Spacing.sm,
  },
});
