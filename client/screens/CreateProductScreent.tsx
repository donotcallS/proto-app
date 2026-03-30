import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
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
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";
import { productApi } from "@/lib/api";

type CreateProductRoute = RouteProp<RootStackParamList, "CreateProductFromDestination">;

export default function CreateProductScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { user } = useUser();
  const navigation = useNavigation();
  const route = useRoute<CreateProductRoute>();
  const prefill = (route.params as any) ?? {};

  const [title, setTitle] = useState(prefill.destination ? `${prefill.destination} 여행 상품` : "");
  const [subtitle, setSubtitle] = useState("");
  const [departureArea, setDepartureArea] = useState("");
  const [destinationSummary, setDestinationSummary] = useState(prefill.destination ?? "");
  const [destinationContentId] = useState<string | undefined>(prefill.destinationContentId);
  const [thumbnail] = useState<string | undefined>(prefill.thumbnail);
  const [basePrice, setBasePrice] = useState("");
  const [minPassengers, setMinPassengers] = useState("8");
  const [maxPassengers, setMaxPassengers] = useState("20");
  const [description, setDescription] = useState(prefill.description ?? "");
  const [estimatedDuration, setEstimatedDuration] = useState("당일");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stops, setStops] = useState<{ name: string }[]>(prefill.stops ?? []);
  const [newStopName, setNewStopName] = useState("");
  const [departureDate, setDepartureDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const addStop = () => {
    if (!newStopName.trim()) return;
    setStops([...stops, { name: newStopName.trim() }]);
    setNewStopName("");
    Haptics.selectionAsync();
  };

  const removeStop = (index: number) => {
    setStops(stops.filter((_, i) => i !== index));
    Haptics.selectionAsync();
  };

  const handleSubmit = async () => {
    if (!user) return;

    if (!title.trim() || !departureArea.trim() || !destinationSummary.trim() || !basePrice) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsSubmitting(true);

    try {
      await productApi.create({
        creatorId: user.id,
        creatorName: user.name,
        title: title.trim(),
        subtitle: subtitle.trim() || undefined,
        departureArea: departureArea.trim(),
        destinationSummary: destinationSummary.trim(),
        destinationContentId,
        thumbnail,
        description: description.trim() || undefined,
        estimatedDuration: estimatedDuration.trim() || undefined,
        departureDate: departureDate.toISOString(),
        minPassengers: parseInt(minPassengers, 10) || 8,
        maxPassengers: parseInt(maxPassengers, 10) || 20,
        basePrice: parseInt(basePrice, 10),
        status: "recruiting",
        stops: stops.map((s, i) => ({
          stopOrder: i + 1,
          name: s.name,
        })),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error("Failed to create product:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const bookingDeadline = new Date(departureDate.getTime() - 3 * 24 * 60 * 60 * 1000);

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.lg,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: Spacing.lg,
      }}
    >
      {thumbnail ? (
        <View style={[styles.section, { marginBottom: Spacing.lg }]}>
          <Image source={{ uri: thumbnail }} style={styles.thumbnailPreview} resizeMode="cover" />
        </View>
      ) : null}

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>상품명</ThemedText>
        <TextInput
          style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
          placeholder="예: 강서구 출발 남이섬 봄꽃 여행"
          placeholderTextColor={theme.textSecondary}
          value={title}
          onChangeText={setTitle}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>부제목</ThemedText>
        <TextInput
          style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
          placeholder="예: 소규모 당일 버스 여행"
          placeholderTextColor={theme.textSecondary}
          value={subtitle}
          onChangeText={setSubtitle}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>출발 권역</ThemedText>
        <TextInput
          style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
          placeholder="예: 서울 강서구"
          placeholderTextColor={theme.textSecondary}
          value={departureArea}
          onChangeText={setDepartureArea}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>도착지 요약</ThemedText>
        <TextInput
          style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
          placeholder="예: 남이섬"
          placeholderTextColor={theme.textSecondary}
          value={destinationSummary}
          onChangeText={setDestinationSummary}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>출발일</ThemedText>
        <Pressable
          style={[styles.input, styles.dateButton, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}
          onPress={() => setShowDatePicker(true)}
        >
          <ThemedText>{format(departureDate, "yyyy년 M월 d일 (EEE) HH:mm", { locale: ko })}</ThemedText>
          <Feather name="calendar" size={18} color={theme.textSecondary} />
        </Pressable>
        <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 6 }}>
          자동 모집 마감: {format(bookingDeadline, "M월 d일 (EEE) HH:mm", { locale: ko })}
        </ThemedText>

        {showDatePicker ? (
          <DateTimePicker
            value={departureDate}
            mode="datetime"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(_e, selectedDate) => {
              setShowDatePicker(Platform.OS === "ios");
              if (selectedDate) setDepartureDate(selectedDate);
            }}
          />
        ) : null}
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>코스 경유지</ThemedText>
        {stops.length > 0 ? (
          <View style={{ marginBottom: Spacing.sm }}>
            {stops.map((stop, index) => (
              <View
                key={index}
                style={[styles.stopItem, { backgroundColor: theme.backgroundDefault }]}
              >
                <View style={[styles.stopDot, { backgroundColor: theme.primary }]}>
                  <ThemedText style={styles.stopDotText}>{index + 1}</ThemedText>
                </View>
                <ThemedText type="body" style={{ flex: 1 }}>{stop.name}</ThemedText>
                <Pressable onPress={() => removeStop(index)} hitSlop={8}>
                  <Feather name="x" size={18} color={theme.textSecondary} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.stopInputRow}>
          <TextInput
            style={[styles.input, { flex: 1, backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="코스 장소 이름 입력"
            placeholderTextColor={theme.textSecondary}
            value={newStopName}
            onChangeText={setNewStopName}
            onSubmitEditing={addStop}
          />
          <Pressable
            style={[styles.addStopButton, { backgroundColor: newStopName.trim() ? theme.primary : theme.border }]}
            onPress={addStop}
            disabled={!newStopName.trim()}
          >
            <Feather name="plus" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.section, { flex: 1 }]}>
          <ThemedText type="h4" style={styles.label}>기준 가격</ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="50000"
            placeholderTextColor={theme.textSecondary}
            value={basePrice}
            onChangeText={setBasePrice}
            keyboardType="number-pad"
          />
        </View>
        <View style={{ width: Spacing.md }} />
        <View style={[styles.section, { flex: 1 }]}>
          <ThemedText type="h4" style={styles.label}>기간</ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="당일 / 1박2일"
            placeholderTextColor={theme.textSecondary}
            value={estimatedDuration}
            onChangeText={setEstimatedDuration}
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.section, { flex: 1 }]}>
          <ThemedText type="h4" style={styles.label}>최소 인원</ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="8"
            placeholderTextColor={theme.textSecondary}
            value={minPassengers}
            onChangeText={setMinPassengers}
            keyboardType="number-pad"
          />
        </View>
        <View style={{ width: Spacing.md }} />
        <View style={[styles.section, { flex: 1 }]}>
          <ThemedText type="h4" style={styles.label}>최대 인원</ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="20"
            placeholderTextColor={theme.textSecondary}
            value={maxPassengers}
            onChangeText={setMaxPassengers}
            keyboardType="number-pad"
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.label}>상품 설명</ThemedText>
        <TextInput
          style={[styles.textArea, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
          placeholder="상품 소개, 추천 포인트, 일정 특징을 적어주세요"
          placeholderTextColor={theme.textSecondary}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
        />
      </View>

      <Button
        onPress={handleSubmit}
        disabled={isSubmitting || !title.trim() || !departureArea.trim() || !destinationSummary.trim() || !basePrice}
        style={styles.submitButton}
      >
        {isSubmitting ? "저장 중..." : "상품 저장하기"}
      </Button>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: Spacing.xl },
  label: { marginBottom: Spacing.sm },
  input: {
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    fontSize: 16,
    borderWidth: 1,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  textArea: {
    minHeight: 120,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    fontSize: 16,
    borderWidth: 1,
  },
  row: { flexDirection: "row" },
  thumbnailPreview: {
    width: "100%",
    height: 180,
    borderRadius: BorderRadius.lg,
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
  submitButton: {
    marginBottom: Spacing["2xl"],
  },
});