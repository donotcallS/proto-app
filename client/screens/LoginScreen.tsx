import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Image,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  const { login } = useUser();
  const [name, setName] = useState("");
  const [isDriver, setIsDriver] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!name.trim()) return;
    setIsLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await login(name.trim(), isDriver);
    setIsLoading(false);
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
            <Pressable
              style={[
                styles.roleButton,
                {
                  backgroundColor: !isDriver ? theme.primary : theme.backgroundDefault,
                  borderColor: !isDriver ? theme.primary : theme.border,
                },
              ]}
              onPress={() => {
                setIsDriver(false);
                Haptics.selectionAsync();
              }}
            >
              <ThemedText
                style={[
                  styles.roleText,
                  { color: !isDriver ? "#FFFFFF" : theme.text },
                ]}
              >
                여행객
              </ThemedText>
            </Pressable>
            <Pressable
              style={[
                styles.roleButton,
                {
                  backgroundColor: isDriver ? theme.primary : theme.backgroundDefault,
                  borderColor: isDriver ? theme.primary : theme.border,
                },
              ]}
              onPress={() => {
                setIsDriver(true);
                Haptics.selectionAsync();
              }}
            >
              <ThemedText
                style={[
                  styles.roleText,
                  { color: isDriver ? "#FFFFFF" : theme.text },
                ]}
              >
                버스 기사
              </ThemedText>
            </Pressable>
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
    marginBottom: Spacing["4xl"],
  },
  logo: {
    width: 100,
    height: 100,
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
    marginBottom: Spacing["3xl"],
  },
  roleButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  roleButton: {
    flex: 1,
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  roleText: {
    fontSize: 16,
    fontWeight: "600",
  },
  loginButton: {
    marginTop: Spacing.lg,
  },
  footer: {
    paddingTop: Spacing.xl,
  },
});
