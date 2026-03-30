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
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { RootStackParamList } from "@/types/navigation";
import { Product } from "@/types";
import { productApi } from "@/lib/api";

function ProductCard({
  product,
  onPress,
}: {
  product: Product;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const progress = Math.min(product.currentPassengers / product.minPassengers, 1);
  const seatsLeft = product.maxPassengers - product.currentPassengers;

  const statusTextMap: Record<string, string> = {
    recruiting: "모집중",
    ready_for_assignment: "기사 배정 대기",
    assigned: "기사 배정 완료",
    cancelled: "모집 실패",
    completed: "완료",
  };

  return (
    <Pressable onPress={onPress} style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
      {product.thumbnail ? (
        <Image source={{ uri: product.thumbnail }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder, { backgroundColor: theme.border }]}>
          <Feather name="map-pin" size={28} color={theme.textSecondary} />
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <ThemedText type="h4" style={{ flex: 1 }} numberOfLines={2}>
            {product.title}
          </ThemedText>
          <View style={[styles.badge, { backgroundColor: theme.primary + "20" }]}>
            <ThemedText type="small" style={{ color: theme.primary, fontWeight: "700" }}>
              {statusTextMap[product.status] ?? product.status}
            </ThemedText>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Feather name="map-pin" size={14} color={theme.textSecondary} />
          <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
            {product.departureArea} → {product.destinationSummary}
          </ThemedText>
        </View>

        <View style={styles.metaRow}>
          <Feather name="calendar" size={14} color={theme.textSecondary} />
          <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
            {format(new Date(product.departureDate), "M월 d일 (EEE)", { locale: ko })}
          </ThemedText>
        </View>

        <View style={{ marginTop: Spacing.md }}>
          <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progress * 100}%`,
                  backgroundColor: progress >= 1 ? Colors.light.success : theme.primary,
                },
              ]}
            />
          </View>
          <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 6 }}>
            {product.currentPassengers}/{product.minPassengers}명 · 잔여 {seatsLeft}석
          </ThemedText>
        </View>

        <View style={styles.footerRow}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            1인 가격
          </ThemedText>
          <ThemedText type="h4" style={{ color: theme.primary }}>
            {product.basePrice.toLocaleString()}원
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const loadProducts = async () => {
    try {
      const all = await productApi.getAll();
      setProducts(all.filter((p) => p.status !== "archived"));
    } catch (error) {
      console.error("Failed to load products:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadProducts();
  };

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const q = searchQuery.toLowerCase();
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.departureArea.toLowerCase().includes(q) ||
        p.destinationSummary.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const handleSearch = () => {
    Keyboard.dismiss();
    setSearchQuery(searchInput.trim());
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.backgroundRoot }}>
      <View style={{ paddingTop: headerHeight + Spacing.lg, paddingHorizontal: Spacing.lg }}>
        <View style={[styles.searchBox, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}>
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            onSubmitEditing={handleSearch}
            placeholder="출발지, 도착지, 상품명 검색"
            placeholderTextColor={theme.textSecondary}
            style={[styles.searchInput, { color: theme.text }]}
            returnKeyType="search"
          />
          {searchInput ? (
            <Pressable onPress={() => { setSearchInput(""); setSearchQuery(""); }}>
              <Feather name="x-circle" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        contentContainerStyle={{
          paddingHorizontal: Spacing.lg,
          paddingTop: Spacing.lg,
          paddingBottom: tabBarHeight + insets.bottom + 40,
        }}
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() => navigation.navigate("ProductDetail", { productId: item.id })}
          />
        )}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={theme.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Feather name="inbox" size={40} color={theme.textSecondary} />
            <ThemedText style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
              검색 결과가 없습니다
            </ThemedText>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  searchBox: {
    height: 48,
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    flex: 1,
    marginLeft: Spacing.sm,
    fontSize: 16,
  },
  card: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
    marginBottom: Spacing.lg,
  },
  image: {
    width: "100%",
    height: 160,
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: Spacing.lg,
  },
  headerRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.sm,
  },
  progressBar: {
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
  },
  footerRow: {
    marginTop: Spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
});