import React, { useState, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  TextInput,
  Image,
  Pressable,
  ImageSourcePropType,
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
import { Trip } from "@/types";
import { tripStorage } from "@/lib/storage";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const DESTINATION_IMAGES: { [key: string]: ImageSourcePropType } = {
  강릉: require("../assets/images/dest-beach.jpg"),
  경포대: require("../assets/images/dest-beach.jpg"),
  부산: require("../assets/images/dest-beach.jpg"),
  해운대: require("../assets/images/dest-beach.jpg"),
  전주: require("../assets/images/dest-temple.jpg"),
  한옥마을: require("../assets/images/dest-temple.jpg"),
  경주: require("../assets/images/dest-temple.jpg"),
  속초: require("../assets/images/dest-mountain.jpg"),
  설악산: require("../assets/images/dest-mountain.jpg"),
  시장: require("../assets/images/dest-market.jpg"),
  맛집: require("../assets/images/dest-market.jpg"),
  호수: require("../assets/images/dest-lake.jpg"),
  가평: require("../assets/images/dest-lake.jpg"),
  벚꽃: require("../assets/images/dest-spring.jpg"),
  꽃: require("../assets/images/dest-spring.jpg"),
  일출: require("../assets/images/dest-sunset.jpg"),
  일몰: require("../assets/images/dest-sunset.jpg"),
  캠핑: require("../assets/images/dest-camping.jpg"),
};

const getDestinationImage = (destination: string): ImageSourcePropType => {
  for (const [keyword, image] of Object.entries(DESTINATION_IMAGES)) {
    if (destination.includes(keyword)) {
      return image;
    }
  }
  return require("../assets/images/dest-mountain.jpg");
};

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

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const seatsLeft = trip.maxPassengers - trip.currentPassengers;
  const progress = trip.currentPassengers / trip.minPassengers;
  const isConfirmed = trip.status === "confirmed";
  const destinationImage = getDestinationImage(trip.destination);

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={animatedStyle}
      >
        <View
          style={[styles.tripCard, { backgroundColor: theme.backgroundDefault }]}
        >
          <Image
            source={destinationImage}
            style={styles.tripImage}
            resizeMode="cover"
          />
          <View style={styles.tripContent}>
            <View style={styles.tripHeader}>
              <View style={styles.routeContainer}>
                <ThemedText type="h4" numberOfLines={1}>
                  {trip.departure}
                </ThemedText>
                <Feather
                  name="arrow-right"
                  size={14}
                  color={theme.primary}
                  style={styles.arrowIcon}
                />
                <ThemedText type="h4" numberOfLines={1} style={{ flex: 1 }}>
                  {trip.destination}
                </ThemedText>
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
                      : Colors.light.warning,
                    fontWeight: "600",
                  }}
                >
                  {isConfirmed ? "확정" : "모집중"}
                </ThemedText>
              </View>
            </View>

            <View style={styles.tripDetails}>
              <View style={styles.detailRow}>
                <Feather name="calendar" size={13} color={theme.textSecondary} />
                <ThemedText
                  type="small"
                  style={{ color: theme.textSecondary, marginLeft: 4 }}
                >
                  {format(new Date(trip.departureDate), "M월 d일 (EEE)", {
                    locale: ko,
                  })}
                </ThemedText>
              </View>
              <View style={styles.detailRow}>
                <Feather name="user" size={13} color={theme.textSecondary} />
                <ThemedText
                  type="small"
                  style={{ color: theme.textSecondary, marginLeft: 4 }}
                >
                  {trip.driverName}
                </ThemedText>
              </View>
            </View>

            <View style={styles.tripFooter}>
              <View style={styles.seatsContainer}>
                <View
                  style={[styles.progressBar, { backgroundColor: theme.border }]}
                >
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
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  {trip.currentPassengers}/{trip.minPassengers}명 | 잔여{" "}
                  {seatsLeft}석
                </ThemedText>
              </View>
              <View style={styles.priceContainer}>
                <ThemedText type="h4" style={{ color: theme.primary }}>
                  {trip.pricePerPerson.toLocaleString()}원
                </ThemedText>
              </View>
            </View>
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const loadTrips = async () => {
    try {
      const availableTrips = await tripStorage.getAvailable();
      setTrips(availableTrips);
    } catch (error) {
      console.error("Failed to load trips:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadTrips();
  };

  const filteredTrips = trips.filter(
    (trip) =>
      trip.departure.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trip.destination.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <View
        style={[
          styles.searchInputContainer,
          { backgroundColor: theme.backgroundDefault },
        ]}
      >
        <Feather name="search" size={20} color={theme.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="출발지 또는 도착지 검색"
          placeholderTextColor={theme.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 ? (
          <Pressable onPress={() => setSearchQuery("")}>
            <Feather name="x-circle" size={18} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.resultInfo}>
        <ThemedText type="body" style={{ fontWeight: "600" }}>
          모집 중인 여행
        </ThemedText>
        <View
          style={[styles.countBadge, { backgroundColor: theme.primary + "20" }]}
        >
          <ThemedText type="small" style={{ color: theme.primary }}>
            {filteredTrips.length}개
          </ThemedText>
        </View>
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Image
        source={require("../assets/images/empty-trips.png")}
        style={styles.emptyImage}
        resizeMode="contain"
      />
      <ThemedText type="h4" style={styles.emptyTitle}>
        {searchQuery ? "검색 결과가 없어요" : "등록된 여행이 없어요"}
      </ThemedText>
      <ThemedText
        type="body"
        style={{ color: theme.textSecondary, textAlign: "center" }}
      >
        {searchQuery
          ? "다른 검색어로 시도해보세요"
          : "곧 새로운 여행이 등록될 거예요.\n잠시 후 다시 확인해주세요!"}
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
      data={filteredTrips}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <TripCard
          trip={item}
          index={index}
          onPress={() => {
            Haptics.selectionAsync();
            navigation.navigate("TripDetail", { tripId: item.id });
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
  headerContainer: {
    marginBottom: Spacing.lg,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    height: "100%",
  },
  resultInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  countBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  tripCard: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  tripImage: {
    width: "100%",
    height: 140,
  },
  tripContent: {
    padding: Spacing.md,
  },
  tripHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  routeContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: Spacing.sm,
  },
  arrowIcon: {
    marginHorizontal: Spacing.xs,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  tripDetails: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  tripFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  seatsContainer: {
    flex: 1,
    marginRight: Spacing.md,
  },
  progressBar: {
    height: 5,
    borderRadius: 3,
    marginBottom: Spacing.xs,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  priceContainer: {
    alignItems: "flex-end",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing["2xl"],
    paddingTop: Spacing["4xl"],
  },
  emptyImage: {
    width: 160,
    height: 160,
    marginBottom: Spacing.xl,
    opacity: 0.9,
  },
  emptyTitle: {
    marginBottom: Spacing.sm,
  },
});
