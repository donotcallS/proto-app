import React, { useState, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  Pressable,
  ActivityIndicator,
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
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { Booking, Product } from "@/types";
import { bookingApi, productApi } from "@/lib/api";
import { RootStackParamList } from "@/types/navigation";

type BookingWithProduct = Booking & { product?: Product };

function BookingCard({
  booking,
  onPress,
}: {
  booking: BookingWithProduct;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  if (!booking.product) return null;

  const product = booking.product;

  return (
    <Pressable onPress={onPress} style={[styles.card, { backgroundColor: theme.backgroundDefault }]}>
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: theme.primary + "20" }]}>
          <ThemedText type="small" style={{ color: theme.primary, fontWeight: "700" }}>
            예약완료
          </ThemedText>
        </View>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {format(new Date(booking.createdAt), "M월 d일 예약", { locale: ko })}
        </ThemedText>
      </View>

      <ThemedText type="h4">{product.title}</ThemedText>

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

      <View style={styles.metaRow}>
        <Feather name="users" size={14} color={theme.textSecondary} />
        <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 6 }}>
          예약 인원 {booking.seats}명
        </ThemedText>
      </View>

      <View style={styles.footerRow}>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          결제 금액
        </ThemedText>
        <ThemedText type="h4" style={{ color: theme.primary }}>
          {booking.totalPrice.toLocaleString()}원
        </ThemedText>
      </View>
    </Pressable>
  );
}

export default function MyTripsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useUser();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [bookings, setBookings] = useState<BookingWithProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = async () => {
    if (!user) return;

    try {
      const userBookings = await bookingApi.getByUser(user.id);

      const bookingsWithProducts = await Promise.all(
        userBookings.map(async (booking) => {
          const product = await productApi.getById(booking.productId);
          return {
            ...booking,
            product: product ?? undefined,
          };
        })
      );

      setBookings(bookingsWithProducts);
    } catch (error) {
      console.error("Failed to load bookings:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [user?.id])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadData();
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingHorizontal: Spacing.lg,
        paddingBottom: tabBarHeight + insets.bottom + 40,
      }}
      data={bookings}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <BookingCard
          booking={item}
          onPress={() => navigation.navigate("ProductDetail", { productId: item.productId })}
        />
      )}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={theme.primary} />
      }
      ListEmptyComponent={
        <View style={styles.center}>
          <Feather name="calendar" size={40} color={theme.textSecondary} />
          <ThemedText style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
            예약한 상품이 없습니다
          </ThemedText>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 80 },
  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.sm,
  },
  footerRow: {
    marginTop: Spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});