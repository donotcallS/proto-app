import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  TextInput,
  Image,
  Pressable,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  FadeInDown,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";

import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface DestinationData {
  contentId: string;
  title: string;
  thumbnail: string;
  description: string;
  area: string;
}

interface ThemeData {
  id: string;
  name: string;
  destinations: DestinationData[];
}

interface ThemesResponse {
  success: boolean;
  data: {
    themes: ThemeData[];
  };
}

interface TripListing {
  id: string;
  departure: string;
  destination: string;
  thumbnail: string;
  driverName: string;
  departureDate: string;
  currentPassengers: number;
  minPassengers: number;
  maxPassengers: number;
  pricePerPerson: number;
  status: "recruiting" | "confirmed";
  contentId: string;
}

const DEPARTURES = ["서울", "인천", "수원", "대전", "부산", "광주", "대구"];

function generateTripListings(destinations: DestinationData[]): TripListing[] {
  const driverNames = ["김기사", "이기사", "박기사", "최기사", "정기사", "한기사", "오기사", "유기사", "조기사", "임기사"];
  const today = new Date();
  
  return destinations.slice(0, 10).map((dest, index) => {
    const departureDate = new Date(today);
    departureDate.setDate(today.getDate() + Math.floor(Math.random() * 14) + 1);
    
    const minPassengers = Math.floor(Math.random() * 5) + 8;
    const currentPassengers = Math.floor(Math.random() * minPassengers);
    const isConfirmed = currentPassengers >= minPassengers;
    
    return {
      id: `trip_${dest.contentId}`,
      departure: DEPARTURES[index % DEPARTURES.length],
      destination: dest.title,
      thumbnail: dest.thumbnail,
      driverName: driverNames[index % driverNames.length],
      departureDate: departureDate.toISOString(),
      currentPassengers,
      minPassengers,
      maxPassengers: minPassengers + 5,
      pricePerPerson: (Math.floor(Math.random() * 10) + 3) * 10000,
      status: isConfirmed ? "confirmed" : "recruiting",
      contentId: dest.contentId,
    };
  });
}

function TripCard({
  trip,
  onPress,
  index,
}: {
  trip: TripListing;
  onPress: () => void;
  index: number;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const seatsLeft = trip.maxPassengers - trip.currentPassengers;
  const progress = trip.currentPassengers / trip.minPassengers;
  const isConfirmed = trip.status === "confirmed";

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
    const weekday = weekdays[date.getDay()];
    return `${month}월 ${day}일 (${weekday})`;
  };

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.98, { damping: 15 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 15 });
        }}
        style={animatedStyle}
      >
        <View
          style={[styles.tripCard, { backgroundColor: theme.backgroundDefault }]}
        >
          <Image
            source={{ uri: trip.thumbnail }}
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
                  {formatDate(trip.departureDate)}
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

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading, refetch, isRefetching } = useQuery<ThemesResponse>({
    queryKey: ["/api/destinations/themes"],
  });

  const tripListings = useMemo(() => {
    if (!data?.data?.themes) return [];
    const allDestinations: DestinationData[] = [];
    const seenIds = new Set<string>();
    
    for (const themeData of data.data.themes) {
      for (const dest of themeData.destinations) {
        if (!seenIds.has(dest.contentId) && dest.thumbnail) {
          seenIds.add(dest.contentId);
          allDestinations.push(dest);
        }
        if (allDestinations.length >= 10) break;
      }
      if (allDestinations.length >= 10) break;
    }
    
    return generateTripListings(allDestinations);
  }, [data]);

  const filteredTrips = useMemo(() => {
    if (!searchQuery.trim()) return tripListings;
    const query = searchQuery.toLowerCase();
    return tripListings.filter(
      (trip) =>
        trip.departure.toLowerCase().includes(query) ||
        trip.destination.toLowerCase().includes(query)
    );
  }, [tripListings, searchQuery]);

  const handleSearch = useCallback(() => {
    Keyboard.dismiss();
    setSearchQuery(searchInput.trim());
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [searchInput]);

  const handleClearSearch = useCallback(() => {
    setSearchInput("");
    setSearchQuery("");
  }, []);

  const handleTripPress = (trip: TripListing) => {
    Haptics.selectionAsync();
    navigation.navigate("DestinationDetail", { contentId: trip.contentId });
  };

  const renderListHeader = useCallback(() => (
    <View style={styles.resultInfo}>
      <ThemedText type="body" style={{ fontWeight: "600" }}>
        {searchQuery ? `"${searchQuery}" 검색 결과` : "모집 중인 여행"}
      </ThemedText>
      <View
        style={[styles.countBadge, { backgroundColor: theme.primary + "20" }]}
      >
        <ThemedText type="small" style={{ color: theme.primary }}>
          {filteredTrips.length}개
        </ThemedText>
      </View>
    </View>
  ), [searchQuery, filteredTrips.length, theme.primary]);

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Feather name="search" size={48} color={theme.textSecondary} />
      <ThemedText type="h4" style={styles.emptyTitle}>
        {searchQuery ? "검색 결과가 없어요" : "등록된 여행이 없어요"}
      </ThemedText>
      <ThemedText
        type="body"
        style={{ color: theme.textSecondary, textAlign: "center" }}
      >
        {searchQuery
          ? "다른 검색어로 시도해보세요"
          : "곧 새로운 여행이 등록될 거예요"}
      </ThemedText>
    </View>
  );

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <ThemedText style={{ marginTop: Spacing.md, color: theme.textSecondary }}>
          여행 정보를 불러오는 중...
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.backgroundRoot }}>
      <View style={[styles.searchHeader, { paddingTop: headerHeight + Spacing.lg }]}>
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
            value={searchInput}
            onChangeText={setSearchInput}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            blurOnSubmit={false}
          />
          {searchInput.length > 0 ? (
            <Pressable onPress={handleClearSearch}>
              <Feather name="x-circle" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={handleSearch}
            style={[styles.searchButton, { backgroundColor: theme.primary }]}
          >
            <ThemedText style={{ color: "#FFFFFF", fontWeight: "600" }}>
              검색
            </ThemedText>
          </Pressable>
        </View>
      </View>
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        keyboardShouldPersistTaps="handled"
        data={filteredTrips}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <TripCard
            trip={item}
            index={index}
            onPress={() => handleTripPress(item)}
          />
        )}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmpty}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={theme.primary}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  searchHeader: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.xs,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    height: "100%",
  },
  searchButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginLeft: Spacing.xs,
  },
  resultInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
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
    backgroundColor: "#E0E0E0",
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
  emptyTitle: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
});
