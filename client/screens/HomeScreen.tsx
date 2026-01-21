import React, { useState, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  TextInput,
  Image,
  Pressable,
  ScrollView,
  Dimensions,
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
  FadeInRight,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { Trip } from "@/types";
import { tripStorage } from "@/lib/storage";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DESTINATION_WIDTH = (SCREEN_WIDTH - Spacing.lg * 3) / 2;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const THEMES = [
  { id: "wellness", name: "웰니스 관광", icon: "heart", color: "#4A90E2" },
  { id: "beach", name: "바다여행", icon: "sun", color: "#48BB78" },
  { id: "night", name: "야간관광", icon: "moon", color: "#805AD5" },
  { id: "market", name: "전통시장", icon: "shopping-bag", color: "#F6AD55" },
  { id: "hiking", name: "하이킹", icon: "trending-up", color: "#38A169" },
  { id: "culture", name: "문화유산", icon: "book", color: "#DD6B20" },
  { id: "camping", name: "캠핑", icon: "compass", color: "#319795" },
  { id: "food", name: "맛집투어", icon: "coffee", color: "#E53E3E" },
];

const DESTINATIONS = [
  {
    id: "1",
    name: "해운대 해수욕장",
    location: "부산광역시",
    image: require("../assets/images/dest-beach.jpg"),
  },
  {
    id: "2",
    name: "경복궁",
    location: "서울특별시",
    image: require("../assets/images/dest-temple.jpg"),
  },
  {
    id: "3",
    name: "설악산 국립공원",
    location: "강원도 속초시",
    image: require("../assets/images/dest-mountain.jpg"),
  },
  {
    id: "4",
    name: "광장시장",
    location: "서울특별시",
    image: require("../assets/images/dest-market.jpg"),
  },
  {
    id: "5",
    name: "청평호",
    location: "경기도 가평군",
    image: require("../assets/images/dest-lake.jpg"),
  },
  {
    id: "6",
    name: "진해 벚꽃길",
    location: "경남 창원시",
    image: require("../assets/images/dest-spring.jpg"),
  },
  {
    id: "7",
    name: "정동진",
    location: "강원도 강릉시",
    image: require("../assets/images/dest-sunset.jpg"),
  },
  {
    id: "8",
    name: "자라섬 캠핑장",
    location: "경기도 가평군",
    image: require("../assets/images/dest-camping.jpg"),
  },
];

function ThemeItem({
  theme,
  index,
  isSelected,
  onPress,
}: {
  theme: (typeof THEMES)[0];
  index: number;
  isSelected: boolean;
  onPress: () => void;
}) {
  const { theme: colors } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View entering={FadeInRight.delay(index * 50).springify()}>
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 15 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 15 });
        }}
        style={[styles.themeItem, animatedStyle]}
      >
        <View
          style={[
            styles.themeIconContainer,
            {
              backgroundColor: isSelected ? theme.color : colors.backgroundDefault,
              borderColor: isSelected ? theme.color : colors.border,
            },
          ]}
        >
          <Feather
            name={theme.icon as any}
            size={24}
            color={isSelected ? "#FFFFFF" : theme.color}
          />
          {isSelected ? (
            <View style={[styles.themeBadge, { backgroundColor: Colors.light.error }]}>
              <ThemedText type="small" style={styles.themeBadgeText}>
                인기
              </ThemedText>
            </View>
          ) : null}
        </View>
        <ThemedText
          type="small"
          style={[
            styles.themeName,
            { color: isSelected ? theme.color : colors.text },
          ]}
          numberOfLines={1}
        >
          {theme.name}
        </ThemedText>
      </AnimatedPressable>
    </Animated.View>
  );
}

function DestinationCard({
  destination,
  index,
  onPress,
}: {
  destination: (typeof DESTINATIONS)[0];
  index: number;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 100).springify()}
      style={styles.destinationWrapper}
    >
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.97, { damping: 15 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 15 });
        }}
        style={animatedStyle}
      >
        <View style={styles.destinationCard}>
          <Image
            source={destination.image}
            style={styles.destinationImage}
            resizeMode="cover"
          />
          <View style={styles.destinationInfo}>
            <ThemedText type="h4" numberOfLines={1}>
              {destination.name}
            </ThemedText>
            <ThemedText
              type="small"
              style={{ color: theme.textSecondary }}
              numberOfLines={1}
            >
              {destination.location}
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

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const seatsLeft = trip.maxPassengers - trip.currentPassengers;
  const progress = trip.currentPassengers / trip.minPassengers;
  const isConfirmed = trip.status === "confirmed";

  return (
    <Animated.View entering={FadeInDown.delay(index * 100).springify()}>
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={animatedStyle}
      >
        <View
          style={[styles.tripCard, { backgroundColor: theme.backgroundDefault }]}
        >
          <View style={styles.tripHeader}>
            <View style={styles.routeContainer}>
              <ThemedText type="h4" numberOfLines={1}>
                {trip.departure}
              </ThemedText>
              <Feather
                name="arrow-right"
                size={16}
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
                  color: isConfirmed ? Colors.light.success : Colors.light.warning,
                  fontWeight: "600",
                }}
              >
                {isConfirmed ? "확정" : "모집중"}
              </ThemedText>
            </View>
          </View>

          <View style={styles.tripDetails}>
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
              <Feather name="user" size={14} color={theme.textSecondary} />
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary, marginLeft: 6 }}
              >
                {trip.driverName} 기사님
              </ThemedText>
            </View>
          </View>

          <View style={styles.tripFooter}>
            <View style={styles.seatsContainer}>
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
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {trip.currentPassengers}/{trip.minPassengers}명 (최소) | 잔여{" "}
                {seatsLeft}석
              </ThemedText>
            </View>
            <View style={styles.priceContainer}>
              <ThemedText type="h3" style={{ color: theme.primary }}>
                {trip.pricePerPerson.toLocaleString()}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                원/인
              </ThemedText>
            </View>
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<string | null>("wellness");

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

  const handleDestinationPress = (destination: (typeof DESTINATIONS)[0]) => {
    Haptics.selectionAsync();
    const matchingTrip = trips.find(
      (t) =>
        t.destination.includes(destination.name) ||
        destination.name.includes(t.destination.split(" ")[0])
    );
    if (matchingTrip) {
      navigation.navigate("TripDetail", { tripId: matchingTrip.id });
    }
  };

  const renderHeader = () => (
    <View>
      <View style={styles.sectionHeader}>
        <ThemedText type="h3">테마별 여행</ThemedText>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.themeList}
      >
        {THEMES.map((theme, index) => (
          <ThemeItem
            key={theme.id}
            theme={theme}
            index={index}
            isSelected={selectedTheme === theme.id}
            onPress={() => {
              setSelectedTheme(theme.id);
              Haptics.selectionAsync();
            }}
          />
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <ThemedText type="h3">인기 여행지</ThemedText>
        <Pressable
          onPress={() => Haptics.selectionAsync()}
          style={styles.seeAllButton}
        >
          <ThemedText type="small" style={{ color: theme.primary }}>
            더보기
          </ThemedText>
          <Feather name="chevron-right" size={16} color={theme.primary} />
        </Pressable>
      </View>
      <View style={styles.destinationsGrid}>
        {DESTINATIONS.map((destination, index) => (
          <DestinationCard
            key={destination.id}
            destination={destination}
            index={index}
            onPress={() => handleDestinationPress(destination)}
          />
        ))}
      </View>

      {trips.length > 0 ? (
        <View style={styles.sectionHeader}>
          <ThemedText type="h3">모집 중인 여행</ThemedText>
          <View
            style={[styles.countBadge, { backgroundColor: theme.primary + "20" }]}
          >
            <ThemedText type="small" style={{ color: theme.primary }}>
              {trips.length}개
            </ThemedText>
          </View>
        </View>
      ) : null}
    </View>
  );

  const renderEmpty = () =>
    !isLoading && trips.length === 0 ? (
      <View style={styles.emptyContainer}>
        <Image
          source={require("../assets/images/empty-trips.png")}
          style={styles.emptyImage}
          resizeMode="contain"
        />
        <ThemedText type="h4" style={styles.emptyTitle}>
          모집 중인 여행이 없어요
        </ThemedText>
        <ThemedText
          type="body"
          style={{ color: theme.textSecondary, textAlign: "center" }}
        >
          곧 새로운 여행이 등록될 거예요.{"\n"}잠시 후 다시 확인해주세요!
        </ThemedText>
      </View>
    ) : null;

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={trips}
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
      ListFooterComponent={renderEmpty}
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
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
    marginTop: Spacing.lg,
  },
  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  countBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  themeList: {
    paddingRight: Spacing.lg,
    gap: Spacing.md,
  },
  themeItem: {
    alignItems: "center",
    width: 72,
  },
  themeIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
    borderWidth: 1,
  },
  themeBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  themeBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  themeName: {
    textAlign: "center",
    fontWeight: "500",
  },
  destinationsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  destinationWrapper: {
    width: DESTINATION_WIDTH,
    marginBottom: Spacing.md,
  },
  destinationCard: {
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  destinationImage: {
    width: "100%",
    height: DESTINATION_WIDTH * 0.7,
    borderRadius: BorderRadius.md,
  },
  destinationInfo: {
    paddingTop: Spacing.sm,
  },
  tripCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  tripHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  routeContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: Spacing.sm,
  },
  arrowIcon: {
    marginHorizontal: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  tripDetails: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.md,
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
    marginRight: Spacing.lg,
  },
  progressBar: {
    height: 6,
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
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing["2xl"],
    paddingTop: Spacing["2xl"],
  },
  emptyImage: {
    width: 150,
    height: 150,
    marginBottom: Spacing.xl,
    opacity: 0.9,
  },
  emptyTitle: {
    marginBottom: Spacing.sm,
  },
});
