import React, { useState, useMemo } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  TextInput,
  Image,
  Pressable,
  Dimensions,
  ActivityIndicator,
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
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface DestinationData {
  contentId: string;
  title: string;
  thumbnail: string;
  description: string;
  area: string;
  startDate?: string;
  endDate?: string;
}

interface ThemeData {
  id: string;
  name: string;
  icon: string;
  color: string;
  destinations: DestinationData[];
}

interface ThemesResponse {
  success: boolean;
  data: {
    themes: ThemeData[];
  };
}

function DestinationCard({
  destination,
  index,
  onPress,
}: {
  destination: DestinationData;
  index: number;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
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
          style={[styles.destinationCard, { backgroundColor: theme.backgroundDefault }]}
        >
          <Image
            source={{ uri: destination.thumbnail }}
            style={styles.destinationImage}
            resizeMode="cover"
          />
          <View style={styles.destinationContent}>
            <ThemedText type="h4" numberOfLines={1}>
              {destination.title}
            </ThemedText>
            <View style={styles.locationRow}>
              <Feather name="map-pin" size={13} color={theme.textSecondary} />
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary, marginLeft: 4, flex: 1 }}
                numberOfLines={1}
              >
                {destination.area}
              </ThemedText>
            </View>
            {destination.description ? (
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary, marginTop: Spacing.xs }}
                numberOfLines={2}
              >
                {destination.description}
              </ThemedText>
            ) : null}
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

  const allDestinations = useMemo(() => {
    if (!data?.data?.themes) return [];
    const destinations: DestinationData[] = [];
    const seenIds = new Set<string>();
    
    for (const theme of data.data.themes) {
      for (const dest of theme.destinations) {
        if (!seenIds.has(dest.contentId)) {
          seenIds.add(dest.contentId);
          destinations.push(dest);
        }
        if (destinations.length >= 10) break;
      }
      if (destinations.length >= 10) break;
    }
    return destinations;
  }, [data]);

  const filteredDestinations = useMemo(() => {
    if (!searchQuery.trim()) return allDestinations;
    const query = searchQuery.toLowerCase();
    return allDestinations.filter(
      (dest) =>
        dest.title.toLowerCase().includes(query) ||
        dest.area.toLowerCase().includes(query) ||
        (dest.description && dest.description.toLowerCase().includes(query))
    );
  }, [allDestinations, searchQuery]);

  const handleSearch = () => {
    setSearchQuery(searchInput.trim());
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearchQuery("");
  };

  const handleDestinationPress = (destination: DestinationData) => {
    Haptics.selectionAsync();
    navigation.navigate("DestinationDetail", { contentId: destination.contentId });
  };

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
          placeholder="여행지 이름 또는 지역 검색"
          placeholderTextColor={theme.textSecondary}
          value={searchInput}
          onChangeText={setSearchInput}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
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
      <View style={styles.resultInfo}>
        <ThemedText type="body" style={{ fontWeight: "600" }}>
          {searchQuery ? `"${searchQuery}" 검색 결과` : "추천 여행지"}
        </ThemedText>
        <View
          style={[styles.countBadge, { backgroundColor: theme.primary + "20" }]}
        >
          <ThemedText type="small" style={{ color: theme.primary }}>
            {filteredDestinations.length}개
          </ThemedText>
        </View>
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Feather name="search" size={48} color={theme.textSecondary} />
      <ThemedText type="h4" style={styles.emptyTitle}>
        {searchQuery ? "검색 결과가 없어요" : "여행지가 없어요"}
      </ThemedText>
      <ThemedText
        type="body"
        style={{ color: theme.textSecondary, textAlign: "center" }}
      >
        {searchQuery
          ? "다른 검색어로 시도해보세요"
          : "잠시 후 다시 확인해주세요"}
      </ThemedText>
    </View>
  );

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <ThemedText style={{ marginTop: Spacing.md, color: theme.textSecondary }}>
          여행지 정보를 불러오는 중...
        </ThemedText>
      </View>
    );
  }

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
      data={filteredDestinations}
      keyExtractor={(item) => item.contentId}
      renderItem={({ item, index }) => (
        <DestinationCard
          destination={item}
          index={index}
          onPress={() => handleDestinationPress(item)}
        />
      )}
      ListHeaderComponent={renderHeader}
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
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerContainer: {
    marginBottom: Spacing.lg,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.xs,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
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
  },
  countBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  destinationCard: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  destinationImage: {
    width: "100%",
    height: 160,
    backgroundColor: "#E0E0E0",
  },
  destinationContent: {
    padding: Spacing.md,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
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
