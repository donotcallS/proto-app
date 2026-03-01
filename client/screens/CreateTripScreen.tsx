import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  Alert,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "@/types/navigation";
import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import * as Haptics from "expo-haptics";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { tripApi } from "@/lib/api";

const POPULAR_DESTINATIONS = [
  "강릉 경포대",
  "부산 해운대",
  "전주 한옥마을",
  "속초 설악산",
  "경주 불국사",
  "여수 밤바다",
  "제주도",
  "안동 하회마을",
];

type CreateTripFromDestinationRoute = RouteProp<RootStackParamList, "CreateTripFromDestination">;

export default function CreateTripScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { user } = useUser();
  const navigation = useNavigation();

  const route = useRoute<CreateTripFromDestinationRoute>();
  const prefill = (route.params as any) ?? {};

  const [departure, setDeparture] = useState("");
  const [destination, setDestination] = useState(prefill.destination ?? "");
  const [destinationContentId] = useState<string | undefined>(prefill.destinationContentId);
  const [thumbnail] = useState<string | undefined>(prefill.thumbnail);
  const [departureDate, setDepartureDate] = useState(new Date());
  const [pricePerPerson, setPricePerPerson] = useState("");
  const [minPassengers, setMinPassengers] = useState("8");
  const [maxPassengers, setMaxPassengers] = useState("20");
  const [description, setDescription] = useState(prefill.description ?? "");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stops, setStops] = useState<{ name: string }[]>(prefill.stops ?? []);
  const [newStopName, setNewStopName] = useState("");

  const addStop = () => {
    if (newStopName.trim()) {
      setStops([...stops, { name: newStopName.trim() }]);
      setNewStopName("");
      Haptics.selectionAsync();
    }
  };

  const removeStop = (index: number) => {
    setStops(stops.filter((_, i) => i !== index));
    Haptics.selectionAsync();
  };

  const handleSubmit = async () => {
    if (!user) return;

    if (!departure.trim() || !destination.trim() || !pricePerPerson) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await tripApi.create({
        driverId: user.id,
        driverName: user.name,
        departure: departure.trim(),
        destination: destination.trim(),
        destinationContentId: destinationContentId,
        thumbnail: thumbnail,
        departureDate: departureDate.toISOString(),
        pricePerPerson: parseInt(pricePerPerson, 10),
        minPassengers: parseInt(minPassengers, 10) || 8,
        maxPassengers: parseInt(maxPassengers, 10) || 20,
        description: description.trim() || undefined,
        stops: stops.map((s, i) => ({ stopOrder: i + 1, name: s.name })),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      setDeparture("");
      setDestination("");
      setDepartureDate(new Date());
      setPricePerPerson("");
      setMinPassengers("8");
      setMaxPassengers("20");
      setDescription("");
      setStops([]);
      setNewStopName("");

      navigation.goBack();
    } catch (error) {
      console.error("Failed to create trip:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selectedDate) {
      setDepartureDate(selectedDate);
    }
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      {thumbnail ? (
        <View style={[styles.section, { marginBottom: Spacing.lg }]}>
          <Image
            source={{ uri: thumbnail }}
            style={styles.thumbnailPreview}
            resizeMode="cover"
          />
          <View
            style={[
              styles.thumbnailBadge,
              { backgroundColor: theme.primary + "20" },
            ]}
          >
            <Feather name="image" size={14} color={theme.primary} />
            <ThemedText
              type="small"
              style={{ color: theme.primary, marginLeft: Spacing.xs }}
            >
              추천코스 썸네일 자동 적용
            </ThemedText>
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>
          출발지
        </ThemedText>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.backgroundDefault,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
          placeholder="예: 서울 강서구"
          placeholderTextColor={theme.textSecondary}
          value={departure}
          onChangeText={setDeparture}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>
          도착지
        </ThemedText>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.backgroundDefault,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
          placeholder="어디로 가시나요?"
          placeholderTextColor={theme.textSecondary}
          value={destination}
          onChangeText={setDestination}
        />
        <View style={styles.destinationTags}>
          {POPULAR_DESTINATIONS.slice(0, 4).map((dest) => (
            <Pressable
              key={dest}
              style={[
                styles.destinationTag,
                {
                  backgroundColor:
                    destination === dest
                      ? theme.primary
                      : theme.backgroundSecondary,
                },
              ]}
              onPress={() => {
                setDestination(dest);
                Haptics.selectionAsync();
              }}
            >
              <ThemedText
                type="small"
                style={{
                  color: destination === dest ? "#FFFFFF" : theme.text,
                }}
              >
                {dest}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>
          경유지 (선택)
        </ThemedText>
        {stops.length > 0 ? (
          <View style={{ marginBottom: Spacing.sm }}>
            {stops.map((stop, index) => (
              <View
                key={index}
                style={[
                  styles.stopItem,
                  { backgroundColor: theme.backgroundDefault },
                ]}
              >
                <View style={[styles.stopDot, { backgroundColor: theme.primary }]}>
                  <ThemedText style={styles.stopDotText}>{index + 1}</ThemedText>
                </View>
                <ThemedText type="body" style={{ flex: 1 }}>
                  {stop.name}
                </ThemedText>
                <Pressable onPress={() => removeStop(index)} hitSlop={8}>
                  <Feather name="x" size={18} color={theme.textSecondary} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
        <View style={styles.stopInputRow}>
          <TextInput
            style={[
              styles.input,
              {
                flex: 1,
                backgroundColor: theme.backgroundDefault,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            placeholder="경유지 이름 입력"
            placeholderTextColor={theme.textSecondary}
            value={newStopName}
            onChangeText={setNewStopName}
            onSubmitEditing={addStop}
            returnKeyType="done"
          />
          <Pressable
            style={[
              styles.addStopButton,
              {
                backgroundColor: newStopName.trim()
                  ? theme.primary
                  : theme.border,
              },
            ]}
            onPress={addStop}
            disabled={!newStopName.trim()}
          >
            <Feather name="plus" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>
          출발 날짜
        </ThemedText>
        <Pressable
          style={[
            styles.dateButton,
            { backgroundColor: theme.backgroundDefault },
          ]}
          onPress={() => setShowDatePicker(true)}
        >
          <Feather name="calendar" size={20} color={theme.primary} />
          <ThemedText type="body" style={{ marginLeft: Spacing.sm }}>
            {format(departureDate, "yyyy년 M월 d일 (EEE)", { locale: ko })}
          </ThemedText>
        </Pressable>
        {showDatePicker ? (
          <DateTimePicker
            value={departureDate}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={handleDateChange}
            minimumDate={new Date()}
            locale="ko"
          />
        ) : null}
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>
          1인당 요금 (원)
        </ThemedText>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.backgroundDefault,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
          placeholder="35000"
          placeholderTextColor={theme.textSecondary}
          value={pricePerPerson}
          onChangeText={setPricePerPerson}
          keyboardType="number-pad"
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.section, { flex: 1 }]}>
          <ThemedText type="h4" style={styles.label}>
            최소 인원
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.backgroundDefault,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            placeholder="8"
            placeholderTextColor={theme.textSecondary}
            value={minPassengers}
            onChangeText={setMinPassengers}
            keyboardType="number-pad"
          />
        </View>
        <View style={{ width: Spacing.md }} />
        <View style={[styles.section, { flex: 1 }]}>
          <ThemedText type="h4" style={styles.label}>
            최대 인원
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.backgroundDefault,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            placeholder="20"
            placeholderTextColor={theme.textSecondary}
            value={maxPassengers}
            onChangeText={setMaxPassengers}
            keyboardType="number-pad"
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>
          여행 설명 (선택)
        </ThemedText>
        <TextInput
          style={[
            styles.textArea,
            {
              backgroundColor: theme.backgroundDefault,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
          placeholder="여행 일정이나 특이사항을 알려주세요"
          placeholderTextColor={theme.textSecondary}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      </View>

      <View
        style={[
          styles.previewCard,
          { backgroundColor: theme.backgroundDefault },
        ]}
      >
        <ThemedText type="h4" style={styles.previewTitle}>
          운행 미리보기
        </ThemedText>
        <View style={styles.previewRow}>
          <ThemedText style={{ color: theme.textSecondary }}>노선</ThemedText>
          <ThemedText type="body" style={{ flex: 1, textAlign: "right" }} numberOfLines={2}>
            {departure || "출발지"}
            {stops.length > 0 ? ` → ${stops.map(s => s.name).join(" → ")}` : ""}
            {` → ${destination || "도착지"}`}
          </ThemedText>
        </View>
        <View style={styles.previewRow}>
          <ThemedText style={{ color: theme.textSecondary }}>날짜</ThemedText>
          <ThemedText type="body">
            {format(departureDate, "M월 d일", { locale: ko })}
          </ThemedText>
        </View>
        <View style={styles.previewRow}>
          <ThemedText style={{ color: theme.textSecondary }}>요금</ThemedText>
          <ThemedText type="body">
            {pricePerPerson
              ? `${parseInt(pricePerPerson, 10).toLocaleString()}원/인`
              : "미정"}
          </ThemedText>
        </View>
        <View style={styles.previewRow}>
          <ThemedText style={{ color: theme.textSecondary }}>인원</ThemedText>
          <ThemedText type="body">
            최소 {minPassengers || 8}명 ~ 최대 {maxPassengers || 20}명
          </ThemedText>
        </View>
      </View>

      <Button
        onPress={handleSubmit}
        disabled={
          isSubmitting || !departure.trim() || !destination.trim() || !pricePerPerson
        }
        style={styles.submitButton}
      >
        {isSubmitting ? "등록 중..." : "운행 등록하기"}
      </Button>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.xl,
  },
  label: {
    marginBottom: Spacing.sm,
  },
  input: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    fontSize: 16,
    borderWidth: 1,
  },
  textArea: {
    minHeight: 100,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    fontSize: 16,
    borderWidth: 1,
  },
  destinationTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  destinationTag: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
  },
  row: {
    flexDirection: "row",
  },
  previewCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing["2xl"],
  },
  previewTitle: {
    marginBottom: Spacing.md,
  },
  previewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  submitButton: {
    marginBottom: Spacing["2xl"],
  },
  stopInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  addStopButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  stopItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  stopDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stopDotText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  thumbnailPreview: {
    width: "100%",
    height: 180,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  thumbnailBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
});
