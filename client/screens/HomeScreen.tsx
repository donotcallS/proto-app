import React, { useState } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  Image,
  Pressable,
  ScrollView,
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
  FadeInRight,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";

import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DESTINATION_WIDTH = (SCREEN_WIDTH - Spacing.lg * 3) / 2;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ThemeData {
  id: string;
  name: string;
  icon: string;
  color: string;
  destinations: DestinationData[];
  totalCount: number;
}

interface DestinationData {
  contentId: string;
  title: string;
  thumbnail: string;
  description: string;
  area: string;
  startDate?: string;
  endDate?: string;
}

interface ThemesResponse {
  success: boolean;
  data: {
    themes: ThemeData[];
    featured: DestinationData[];
    isFallback: boolean;
  };
}

function ThemeItem({
  theme,
  index,
  isSelected,
  onPress,
}: {
  theme: ThemeData;
  index: number;
  isSelected: boolean;
  onPress: () => void;
}) {
  const { theme: colors } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const iconName = theme.icon as keyof typeof Feather.glyphMap;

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
            name={iconName}
            size={24}
            color={isSelected ? "#FFFFFF" : theme.color}
          />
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
            source={{ uri: destination.thumbnail }}
            style={styles.destinationImage}
            resizeMode="cover"
          />
          <View style={styles.destinationInfo}>
            <ThemedText type="h4" numberOfLines={1}>
              {destination.title}
            </ThemedText>
            <ThemedText
              type="small"
              style={{ color: theme.textSecondary }}
              numberOfLines={1}
            >
              {destination.area}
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

  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch, isRefetching } = useQuery<ThemesResponse>({
    queryKey: ["/api/destinations/themes"],
  });

  const themes = data?.data?.themes || [];
  const selectedTheme = themes.find((t) => t.id === selectedThemeId) || themes[0];
  const destinations = selectedTheme?.destinations || [];

  const handleDestinationPress = (destination: DestinationData) => {
    Haptics.selectionAsync();
    navigation.navigate("DestinationDetail", { contentId: destination.contentId });
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <ThemedText style={{ marginTop: Spacing.md, color: theme.textSecondary }}>
            여행지 정보를 불러오는 중...
          </ThemedText>
        </View>
      );
    }

    if (isError || themes.length === 0) {
      return (
        <View style={styles.errorContainer}>
          <Feather name="alert-circle" size={48} color={theme.textSecondary} />
          <ThemedText style={{ marginTop: Spacing.md, color: theme.textSecondary }}>
            여행지 정보를 불러올 수 없습니다
          </ThemedText>
          <Pressable
            onPress={() => refetch()}
            style={[styles.retryButton, { backgroundColor: theme.primary }]}
          >
            <ThemedText style={{ color: "#FFFFFF" }}>다시 시도</ThemedText>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.content}>
        <View style={styles.sectionHeader}>
          <ThemedText type="h3">테마별 여행</ThemedText>
          {data?.data?.isFallback ? (
            <View style={[styles.fallbackBadge, { backgroundColor: theme.warning + "20" }]}>
              <ThemedText type="small" style={{ color: theme.warning }}>
                샘플 데이터
              </ThemedText>
            </View>
          ) : null}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.themeList}
        >
          {themes.map((themeItem, index) => (
            <ThemeItem
              key={themeItem.id}
              theme={themeItem}
              index={index}
              isSelected={(selectedThemeId || themes[0]?.id) === themeItem.id}
              onPress={() => {
                setSelectedThemeId(themeItem.id);
                Haptics.selectionAsync();
              }}
            />
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <ThemedText type="h3">
            {selectedTheme?.name || "인기 여행지"}
          </ThemedText>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              if (selectedTheme) {
                navigation.navigate("ThemeDestinations", { themeId: selectedTheme.id });
              }
            }}
            style={styles.seeAllButton}
          >
            <ThemedText type="small" style={{ color: theme.primary }}>
              더보기
            </ThemedText>
            <Feather name="chevron-right" size={16} color={theme.primary} />
          </Pressable>
        </View>
        <View style={styles.destinationsGrid}>
          {destinations.slice(0, 6).map((destination, index) => (
            <DestinationCard
              key={destination.contentId}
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
  };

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
          refreshing={isRefetching}
          onRefresh={refetch}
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
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl * 2,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl * 2,
  },
  retryButton: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
    marginTop: Spacing.lg,
  },
  fallbackBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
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
    backgroundColor: "#E0E0E0",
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
