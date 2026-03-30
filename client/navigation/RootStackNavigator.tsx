import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import ProductDetailScreen from "@/screens/ProductDetailScreen";
import AssignDriverScreen from "@/screens/AssignDriverScreen";
import CreateProductScreen from "@/screens/CreateProductScreen";
import LoginScreen from "@/screens/LoginScreen";
import DestinationDetailScreen from "@/screens/DestinationDetailScreen";
import ThemeDestinationsScreen from "@/screens/ThemeDestinationsScreen";
import DriverPassengersScreen from "@/screens/DriverPassengersScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useUser } from "@/context/UserContext";
import { ActivityIndicator, View } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { RootStackParamList } from "@/types/navigation";

export type { RootStackParamList };

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { user, isLoading } = useUser();
  const { theme } = useTheme();

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.backgroundRoot,
        }}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {user ? (
        <>
          <Stack.Screen name="Main" component={MainTabNavigator} options={{ headerShown: false }} />
          <Stack.Screen
            name="ProductDetail"
            component={ProductDetailScreen}
            options={{ headerTitle: "상품 상세" }}
          />
          <Stack.Screen
            name="AssignDriver"
            component={AssignDriverScreen}
            options={{ headerTitle: "기사 배정" }}
          />
          <Stack.Screen
            name="DestinationDetail"
            component={DestinationDetailScreen}
            options={{ headerTitle: "여행지 정보" }}
          />
          <Stack.Screen
            name="ThemeDestinations"
            component={ThemeDestinationsScreen}
            options={{ headerTitle: "테마별 여행지" }}
          />
          <Stack.Screen
            name="CreateProductFromDestination"
            component={CreateProductScreen}
            options={{ headerTitle: "상품 등록" }}
          />
          <Stack.Screen
            name="DriverPassengers"
            component={DriverPassengersScreen}
            options={({ route }) => ({
              headerTitle: route.params?.tripName ?? "탑승자 명단",
            })}
          />
        </>
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      )}
    </Stack.Navigator>
  );
}