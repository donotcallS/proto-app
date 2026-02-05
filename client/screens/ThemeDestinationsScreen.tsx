import React from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Image,
  Pressable,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH - Spacing.lg * 2;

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
  totalCount: number;
}

export default function ThemeDestinationsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const route = useRoute<RouteProp<RootStackParamList, "ThemeDestinations">>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { themeId } = route.params;

  const { data, isLoading, isError, refetch } = useQuery<{ success: boolean; data: ThemeData }>({
    queryKey: ["/api/destinations/themes", themeId],
  });

  const themeData = data?.data;
  const destinations = themeData?.destinations || [];

  const handleDestinationPress = (destination: DestinationData) => {
    Haptics.selectionAsync();
    navigation.navigate("DestinationDetail", { contentId: destination.contentId });
  };

  const renderItem = ({ item, index }: { item: DestinationData; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
      <Pressable
        onPress={() => handleDestinationPress(item)}
        style={[styles.card, { backgroundColor: theme.backgroundDefault }]}
      >
        <Image
          source={{ uri: item.thumbnail }}
          style={styles.cardImage}
          resizeMode="cover"
        />
        <View style={styles.cardContent}>
          <ThemedText type="h4" numberOfLines={1}>
            {item.title}
          </ThemedText>
          <View style={styles.locationRow}>
            <Feather name="map-pin" size={14} color={theme.textSecondary} />
            <ThemedText
              type="small"
              style={{ color: theme.textSecondary, marginLeft: Spacing.xs }}
              numberOfLines={1}
            >
              {item.area}
            </ThemedText>
          </View>
          {item.description ? (
            <ThemedText
              type="small"
              style={{ color: theme.textSecondary, marginTop: Spacing.xs }}
              numberOfLines={2}
            >
              {item.description}
            </ThemedText>
          ) : null}
          {item.startDate && item.endDate ? (
            <View style={[styles.dateBadge, { backgroundColor: themeData?.color + "20" }]}>
              <Feather name="calendar" size={12} color={themeData?.color} />
              <ThemedText
                type="small"
                style={{ color: themeData?.color, marginLeft: Spacing.xs }}
              >
                {item.startDate} ~ {item.endDate}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={[styles.errorContainer, { backgroundColor: theme.backgroundRoot }]}>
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
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.md,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      data={destinations}
      keyExtractor={(item) => item.contentId}
      renderItem={renderItem}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={[styles.themeBadge, { backgroundColor: themeData?.color + "20" }]}>
            <Feather
              name={themeData?.icon as any}
              size={16}
              color={themeData?.color}
            />
            <ThemedText style={{ color: themeData?.color, marginLeft: Spacing.xs }}>
              {themeData?.name}
            </ThemedText>
          </View>
          <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
            총 {themeData?.totalCount || destinations.length}개의 여행지
          </ThemedText>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Feather name="inbox" size={48} color={theme.textSecondary} />
          <ThemedText style={{ marginTop: Spacing.md, color: theme.textSecondary }}>
            이 테마의 여행지가 없습니다
          </ThemedText>
        </View>
      }
      ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  retryButton: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl * 2,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  themeBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  card: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  cardImage: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 0.5,
    backgroundColor: "#E0E0E0",
  },
  cardContent: {
    padding: Spacing.md,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  dateBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
});
