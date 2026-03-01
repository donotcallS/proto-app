import React from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Linking,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { Trip, TripStop } from "@/types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface SubCourse {
  subnum: number;
  subcontentId: string;
  subname: string;
  subdetailoverview: string;
  subdetailimg: string;
}

interface DestinationDetail {
  contentId: string;
  title: string;
  thumbnail: string;
  description: string;
  address: string;
  addressDetail: string;
  area: string;
  latitude: string;
  longitude: string;
  phone: string;
  homepage: string;
  subCourses?: SubCourse[];
}

function SubCourseTimeline({ subCourses, theme }: { subCourses: SubCourse[]; theme: any }) {
  return (
    <View style={styles.timelineContainer}>
      {subCourses.map((course, index) => (
        <View key={`${course.subnum}-${index}`} style={styles.timelineItem}>
          <View style={styles.timelineLeft}>
            <View style={[styles.timelineDot, { backgroundColor: theme.primary }]}>
              <ThemedText style={styles.timelineDotText}>{course.subnum}</ThemedText>
            </View>
            {index < subCourses.length - 1 ? (
              <View style={[styles.timelineLine, { backgroundColor: theme.primary + "30" }]} />
            ) : null}
          </View>
          <View style={[styles.timelineContent, { backgroundColor: theme.backgroundDefault }]}>
            <ThemedText type="h4" style={{ marginBottom: Spacing.xs }}>
              {course.subname}
            </ThemedText>
            {course.subdetailimg ? (
              <Image
                source={{ uri: course.subdetailimg }}
                style={styles.subCourseImage}
                resizeMode="cover"
              />
            ) : null}
            {course.subdetailoverview ? (
              <ThemedText
                type="body"
                style={{ color: theme.textSecondary, lineHeight: 22, marginTop: Spacing.sm }}
              >
                {course.subdetailoverview.replace(/<[^>]*>/g, "")}
              </ThemedText>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

export default function DestinationDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { user } = useUser();
  const route = useRoute<RouteProp<RootStackParamList, "DestinationDetail">>();
  const navigation = useNavigation();
  const { contentId } = route.params;

  const { data, isLoading, isError } = useQuery<{ success: boolean; data: DestinationDetail }>({
    queryKey: ["/api/destinations", contentId],
  });

  const { data: tripData } = useQuery<{ success: boolean; data: Trip }>({
    queryKey: ["/api/trips/by-content", contentId],
  });

  const destination = data?.data;
  const matchingTrip = tripData?.data;

  const handleCall = () => {
    if (destination?.phone) {
      Linking.openURL(`tel:${destination.phone}`);
    }
  };

  const handleOpenMap = () => {
    if (destination?.latitude && destination?.longitude) {
      const url = `https://map.kakao.com/link/map/${destination.title},${destination.latitude},${destination.longitude}`;
      Linking.openURL(url);
    }
  };

  const handleOpenHomepage = () => {
    if (destination?.homepage) {
      const urlMatch = destination.homepage.match(/href="([^"]+)"/);
      const url = urlMatch ? urlMatch[1] : destination.homepage;
      Linking.openURL(url);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (isError || !destination) {
    return (
      <View style={[styles.errorContainer, { backgroundColor: theme.backgroundRoot }]}>
        <Feather name="alert-circle" size={48} color={theme.textSecondary} />
        <ThemedText style={{ marginTop: Spacing.md, color: theme.textSecondary }}>
          여행지 정보를 불러올 수 없습니다
        </ThemedText>
      </View>
    );
  }

  const hasSubCourses = destination.subCourses && destination.subCourses.length > 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight,
        paddingBottom: insets.bottom + Spacing.xl,
      }}
    >
      <Image
        source={{ uri: destination.thumbnail }}
        style={styles.image}
        resizeMode="cover"
      />

      <View style={styles.content}>
        <ThemedText type="h2">{destination.title}</ThemedText>
        <View style={styles.locationRow}>
          <Feather name="map-pin" size={16} color={theme.textSecondary} />
          <ThemedText
            type="body"
            style={{ color: theme.textSecondary, marginLeft: Spacing.xs, flex: 1 }}
          >
            {destination.address} {destination.addressDetail}
          </ThemedText>
        </View>

        {destination.description ? (
          <View style={styles.section}>
            <ThemedText type="h4" style={{ marginBottom: Spacing.sm }}>
              소개
            </ThemedText>
            <ThemedText type="body" style={{ lineHeight: 24, color: theme.textSecondary }}>
              {destination.description.replace(/<[^>]*>/g, "")}
            </ThemedText>
          </View>
        ) : null}

        {hasSubCourses ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Feather name="navigation" size={20} color={theme.primary} />
              <ThemedText type="h4" style={{ marginLeft: Spacing.sm }}>
                세부 코스
              </ThemedText>
            </View>
            <ThemedText
              type="small"
              style={{ color: theme.textSecondary, marginBottom: Spacing.lg }}
            >
              총 {destination.subCourses!.length}개 코스
            </ThemedText>
            <SubCourseTimeline subCourses={destination.subCourses!} theme={theme} />
          </View>
        ) : null}

        {user?.isDriver ? (
          <Pressable
            style={[styles.tripCard, { backgroundColor: theme.backgroundDefault }]}
            onPress={() => {
              const stops = destination.subCourses?.map((c) => ({ name: c.subname })) ?? [];
              (navigation as any).navigate("CreateTripFromDestination", {
                destination: destination.title,
                destinationContentId: destination.contentId,
                thumbnail: destination.thumbnail,
                description: destination.description,
                stops,
              });
            }}
          >
            <View style={styles.tripCardHeader}>
              <View style={{ flex: 1 }}>
                <ThemedText type="h4">이 코스로 운행 등록하기</ThemedText>
                <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
                  도착지, 경유지, 설명이 자동으로 입력됩니다
                </ThemedText>
              </View>
              <View style={[styles.tripPriceBadge, { backgroundColor: theme.primary }]}>
                <Feather name="plus" size={18} color="#FFFFFF" />
              </View>
            </View>

            {destination.subCourses && destination.subCourses.length > 0 ? (
              <View style={styles.tripStopsPreview}>
                <View style={styles.tripStopsHeader}>
                  <Feather name="navigation" size={14} color={theme.primary} />
                  <ThemedText type="small" style={{ color: theme.primary, marginLeft: 4, fontWeight: "600" }}>
                    경유지 {destination.subCourses.length}곳 자동 입력
                  </ThemedText>
                </View>
                <View style={styles.tripStopsList}>
                  {destination.subCourses.map((course, index) => (
                    <View key={course.subnum} style={styles.tripStopChip}>
                      <View style={[styles.tripStopDot, { backgroundColor: theme.primary }]}>
                        <ThemedText style={styles.tripStopDotText}>{course.subnum}</ThemedText>
                      </View>
                      <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                        {course.subname}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={[styles.bookButton, { backgroundColor: theme.primary }]}>
              <ThemedText style={styles.bookButtonText}>운행 등록하기</ThemedText>
              <Feather name="chevron-right" size={18} color="#FFFFFF" />
            </View>
          </Pressable>
        ) : matchingTrip ? (
          <Pressable
            style={[styles.tripCard, { backgroundColor: theme.backgroundDefault }]}
            onPress={() => navigation.navigate("TripDetail" as any, { tripId: matchingTrip.id })}
          >
            <View style={styles.tripCardHeader}>
              <View style={{ flex: 1 }}>
                <ThemedText type="h4">이 코스로 떠나는 운행</ThemedText>
                <View style={styles.tripRouteRow}>
                  <Feather name="map-pin" size={14} color={theme.primary} />
                  <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: Spacing.xs }}>
                    {matchingTrip.departure} → {matchingTrip.destination}
                  </ThemedText>
                </View>
              </View>
              <View style={[styles.tripPriceBadge, { backgroundColor: theme.primary }]}>
                <ThemedText style={styles.tripPriceText}>
                  {matchingTrip.pricePerPerson.toLocaleString()}원
                </ThemedText>
              </View>
            </View>

            <View style={styles.tripInfoRow}>
              <View style={styles.tripInfoItem}>
                <Feather name="users" size={14} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 4 }}>
                  {matchingTrip.currentPassengers}/{matchingTrip.maxPassengers}명
                </ThemedText>
              </View>
              <View style={styles.tripInfoItem}>
                <Feather name="user-check" size={14} color={theme.textSecondary} />
                <ThemedText type="small" style={{ color: theme.textSecondary, marginLeft: 4 }}>
                  최소 {matchingTrip.minPassengers}명
                </ThemedText>
              </View>
            </View>

            {matchingTrip.stops && matchingTrip.stops.length > 0 ? (
              <View style={styles.tripStopsPreview}>
                <View style={styles.tripStopsHeader}>
                  <Feather name="navigation" size={14} color={theme.primary} />
                  <ThemedText type="small" style={{ color: theme.primary, marginLeft: 4, fontWeight: "600" }}>
                    경유지 {matchingTrip.stops.length}곳
                  </ThemedText>
                </View>
                <View style={styles.tripStopsList}>
                  {matchingTrip.stops.map((stop, index) => (
                    <View key={stop.id || index} style={styles.tripStopChip}>
                      <View style={[styles.tripStopDot, { backgroundColor: theme.primary }]}>
                        <ThemedText style={styles.tripStopDotText}>{stop.stopOrder + 1}</ThemedText>
                      </View>
                      <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                        {stop.name}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={[styles.bookButton, { backgroundColor: theme.primary }]}>
              <ThemedText style={styles.bookButtonText}>예약하기</ThemedText>
              <Feather name="chevron-right" size={18} color="#FFFFFF" />
            </View>
          </Pressable>
        ) : null}

        <View style={styles.actionButtons}>
          {destination.phone ? (
            <Pressable
              onPress={handleCall}
              style={[styles.actionButton, { backgroundColor: theme.primary + "15" }]}
            >
              <Feather name="phone" size={20} color={theme.primary} />
              <ThemedText style={{ color: theme.primary, marginLeft: Spacing.sm }}>
                전화하기
              </ThemedText>
            </Pressable>
          ) : null}

          {destination.latitude && destination.longitude ? (
            <Pressable
              onPress={handleOpenMap}
              style={[styles.actionButton, { backgroundColor: theme.primary + "15" }]}
            >
              <Feather name="map" size={20} color={theme.primary} />
              <ThemedText style={{ color: theme.primary, marginLeft: Spacing.sm }}>
                지도보기
              </ThemedText>
            </Pressable>
          ) : null}

          {destination.homepage ? (
            <Pressable
              onPress={handleOpenHomepage}
              style={[styles.actionButton, { backgroundColor: theme.primary + "15" }]}
            >
              <Feather name="globe" size={20} color={theme.primary} />
              <ThemedText style={{ color: theme.primary, marginLeft: Spacing.sm }}>
                홈페이지
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      </View>
    </ScrollView>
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
  image: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.7,
    backgroundColor: "#E0E0E0",
  },
  content: {
    padding: Spacing.lg,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: Spacing.sm,
  },
  section: {
    marginTop: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  actionButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  timelineContainer: {
    paddingLeft: 4,
  },
  timelineItem: {
    flexDirection: "row",
    minHeight: 80,
  },
  timelineLeft: {
    alignItems: "center",
    width: 32,
    marginRight: Spacing.md,
  },
  timelineDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineDotText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  subCourseImage: {
    width: "100%",
    height: 160,
    borderRadius: BorderRadius.sm,
    backgroundColor: "#E0E0E0",
  },
  tripCard: {
    marginTop: Spacing.xl,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  tripCardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  tripRouteRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  tripPriceBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
  },
  tripPriceText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  tripInfoRow: {
    flexDirection: "row",
    gap: Spacing.lg,
    marginBottom: Spacing.md,
  },
  tripInfoItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  tripStopsPreview: {
    marginBottom: Spacing.md,
  },
  tripStopsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  tripStopsList: {
    gap: Spacing.xs,
  },
  tripStopChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  tripStopDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  tripStopDotText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  bookButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.xs,
  },
  bookButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
});
