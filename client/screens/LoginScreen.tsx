import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Image,
  Pressable,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";

type Role = "traveler" | "driver" | "creator";

const ROLES: { key: Role; label: string; sub: string }[] = [
  { key: "traveler", label: "여행객", sub: "여행 검색 · 예약" },
  { key: "driver", label: "버스 기사", sub: "운행 등록 · 관리" },
  { key: "creator", label: "여행 크리에이터", sub: "여행 코스 기획 · 상품 등록" },
];

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { login } = useUser();
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("traveler");
  const [isLoading, setIsLoading] = useState(false);

 const handleLogin = async () => {
   if (!name.trim()) return;

   try {
     setIsLoading(true);
     await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
     await login(name.trim(), role);
   } catch (error) {
     console.error("로그인 실패:", error);
     alert("로그인 실패: 서버 연결 또는 사용자 생성 중 오류가 발생했습니다.");
   } finally {
     setIsLoading(false);
   }
 };

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing["4xl"] }]}>
      <View style={styles.logoContainer}>
        <Image
          source={require("../../assets/images/icon.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <ThemedText type="h1" style={styles.appName}>
          소풍버스
        </ThemedText>
        <ThemedText type="body" style={[styles.tagline, { color: theme.textSecondary }]}>
          버스 기사와 여행객을 연결하는 플랫폼
        </ThemedText>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputContainer}>
          <ThemedText type="h4" style={styles.label}>
            이름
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
            placeholder="이름을 입력해주세요"
            placeholderTextColor={theme.textSecondary}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
        </View>

        <View style={styles.roleContainer}>
          <ThemedText type="h4" style={styles.label}>
            사용 목적
          </ThemedText>
          <View style={styles.roleButtons}>
            {ROLES.map((r) => {
              const isSelected = role === r.key;
              return (
                <Pressable
                  key={r.key}
                  style={[
                    styles.roleButton,
                    {
                      backgroundColor: isSelected ? theme.primary : theme.backgroundDefault,
                      borderColor: isSelected ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => {
                    setRole(r.key);
                    Haptics.selectionAsync();
                  }}
                >
                  <ThemedText
                    style={[
                      styles.roleText,
                      { color: isSelected ? "#FFFFFF" : theme.text },
                    ]}
                  >
                    {r.label}
                  </ThemedText>
                  <ThemedText
                    style={[
                      styles.roleSub,
                      { color: isSelected ? "rgba(255,255,255,0.8)" : theme.textSecondary },
                    ]}
                  >
                    {r.sub}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Button
          onPress={handleLogin}
          disabled={!name.trim() || isLoading}
          style={styles.loginButton}
        >
          {isLoading ? "로그인 중..." : "시작하기"}
        </Button>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: "center" }}>
          소풍버스는 관광버스 기사와 소규모 여행객을{"\n"}연결하는 매칭 플랫폼입니다.
        </ThemedText>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing["2xl"],
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: Spacing["3xl"],
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: Spacing.lg,
  },
  appName: {
    marginBottom: Spacing.sm,
  },
  tagline: {
    textAlign: "center",
  },
  formContainer: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: Spacing["2xl"],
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
  roleContainer: {
    marginBottom: Spacing["2xl"],
  },
  roleButtons: {
    gap: Spacing.sm,
  },
  roleButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  roleText: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  roleSub: {
    fontSize: 12,
  },
  loginButton: {
    marginTop: Spacing.lg,
  },
  footer: {
    paddingTop: Spacing.xl,
  },
});