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

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const getStatusColor = () => {
    switch (booking.status) {
      case "confirmed":
        return Colors.light.success;
      case "cancelled":
        return Colors.light.error;
      default:
        return Colors.light.warning;
    }
  };

  const getStatusText = () => {
    switch (booking.status) {
      case "confirmed":
        return "확정됨";
      case "cancelled":
        return "취소됨";
      default:
        return "대기중";
    }
  };

  const trip = booking.trip;
  if (!trip) return null;

  return (
    <Animated.View entering={FadeInDown.delay(index * 100).springify()}>
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={animatedStyle}
      >
        <View
          style={[
            styles.bookingCard,
            { backgroundColor: theme.backgroundDefault },
          ]}
        >
          <View style={styles.bookingHeader}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor() + "20" },
              ]}
            >
              <View
                style={[styles.statusDot, { backgroundColor: getStatusColor() }]}
              />
              <ThemedText
                type="small"
                style={{ color: getStatusColor(), fontWeight: "600" }}
              >
                {getStatusText()}
              </ThemedText>
            </View>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {format(new Date(booking.createdAt), "M월 d일 예약", { locale: ko })}
            </ThemedText>
          </View>

          <View style={styles.routeContainer}>
            <ThemedText type="h4">{trip.departure}</ThemedText>
            <Feather
              name="arrow-right"
              size={18}
              color={theme.primary}
              style={styles.arrowIcon}
            />
            <ThemedText type="h4">{trip.destination}</ThemedText>
          </View>

          <View style={styles.bookingDetails}>
            <View style={styles.detailRow}>
              <Feather name="calendar" size={14} color={theme.textSecondary} />
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary, marginLeft: 6 }}
              >
                {format(new Date(trip.departureDate), "M월 d일 (EEE)", {
                  locale: ko,
                })}
              </ThemedText>
            </View>
            <View style={styles.detailRow}>
              <Feather name="users" size={14} color={theme.textSecondary} />
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary, marginLeft: 6 }}
              >
                {booking.seats}명
              </ThemedText>
            </View>
          </View>

          <View style={styles.bookingFooter}>
            <ThemedText type="body" style={{ color: theme.textSecondary }}>
              결제 금액
            </ThemedText>
            <ThemedText type="h3" style={{ color: theme.primary }}>
              {booking.totalPrice.toLocaleString()}원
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
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>("upcoming");

  const loadBookings = async () => {
    if (!user) return;
    try {
      const userBookings = await bookingApi.getByUser(user.id);
      const trips = await tripApi.getAll();
      const tripMap = new Map(trips.map(t => [t.id, t]));
      const bookingsWithTrips = userBookings.map(b => ({
        ...b,
        trip: tripMap.get(b.tripId),
      }));
      setBookings(bookingsWithTrips);
    } catch (error) {
      console.error("Failed to load bookings:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [user])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadBookings();
  };

  const now = new Date();
  const filteredBookings = bookings.filter((booking) => {
    if (!booking.trip) return false;
    const tripDate = new Date(booking.trip.departureDate);
    if (filter === "upcoming") {
      return tripDate >= now && booking.status !== "cancelled";
    }
    return tripDate < now || booking.status === "cancelled";
  });

  const isDriver = user?.isDriver;
  const tripLabel = isDriver ? "운행" : "여행";

  const renderHeader = () => (
    <View style={styles.filterContainer}>
      <Pressable
        style={[
          styles.filterButton,
          {
            backgroundColor:
              filter === "upcoming" ? theme.primary : theme.backgroundDefault,
          },
        ]}
        onPress={() => {
          setFilter("upcoming");
          Haptics.selectionAsync();
        }}
      >
        <ThemedText
          style={[
            styles.filterText,
            { color: filter === "upcoming" ? "#FFFFFF" : theme.text },
          ]}
        >
          예정된 {tripLabel}
        </ThemedText>
      </Pressable>
      <Pressable
        style={[
          styles.filterButton,
          {
            backgroundColor:
              filter === "past" ? theme.primary : theme.backgroundDefault,
          },
        ]}
        onPress={() => {
          setFilter("past");
          Haptics.selectionAsync();
        }}
      >
        <ThemedText
          style={[
            styles.filterText,
            { color: filter === "past" ? "#FFFFFF" : theme.text },
          ]}
        >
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
      <ThemedText
        type="body"
        style={{ color: theme.textSecondary, textAlign: "center" }}
      >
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
      data={filteredBookings}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <BookingCard
          booking={item}
          index={index}
          onPress={() => {
            Haptics.selectionAsync();
            if (item.trip) {
              navigation.navigate("TripDetail", { tripId: item.trip.id });
            }
          }}
        />
      )}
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
  bookingCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  bookingHeader: {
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
  routeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  arrowIcon: {
    marginHorizontal: Spacing.md,
  },
  bookingDetails: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  bookingFooter: {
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
