import React, { useState, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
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
              backgroundColor: isSelected
                ? theme.color
                : colors.backgroundDefault,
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
            <View
              style={[styles.themeBadge, { backgroundColor: Colors.light.error }]}
            >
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
      entering={FadeInDown.delay(index * 80).springify()}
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

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<string | null>("wellness");

  const handleRefresh = () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleDestinationPress = (destination: (typeof DESTINATIONS)[0]) => {
    Haptics.selectionAsync();
  };

  const renderContent = () => (
    <View style={styles.content}>
      <View style={styles.sectionHeader}>
        <ThemedText type="h3">테마별 여행</ThemedText>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.themeList}
      >
        {THEMES.map((themeItem, index) => (
          <ThemeItem
            key={themeItem.id}
            theme={themeItem}
            index={index}
            isSelected={selectedTheme === themeItem.id}
            onPress={() => {
              setSelectedTheme(themeItem.id);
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

      <Animated.View
        entering={FadeInDown.delay(600).springify()}
        style={[styles.ctaCard, { backgroundColor: theme.primary + "15" }]}
      >
        <View style={styles.ctaContent}>
          <ThemedText type="h4" style={{ color: theme.primary }}>
            여행을 찾고 계신가요?
          </ThemedText>
          <ThemedText
            type="small"
            style={{ color: theme.textSecondary, marginTop: 4 }}
          >
            검색 탭에서 모집 중인 여행을 확인하세요
          </ThemedText>
        </View>
        <Feather name="arrow-right" size={24} color={theme.primary} />
      </Animated.View>
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={[]}
      renderItem={() => null}
      ListHeaderComponent={renderContent}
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
  content: {
    flex: 1,
  },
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
  ctaCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.md,
  },
  ctaContent: {
    flex: 1,
  },
});
