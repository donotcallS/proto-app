import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import TripDetailScreen from "@/screens/TripDetailScreen";
import TripBookingScreen from "@/screens/TripBookingScreen";
import LoginScreen from "@/screens/LoginScreen";
import DestinationDetailScreen from "@/screens/DestinationDetailScreen";
import ThemeDestinationsScreen from "@/screens/ThemeDestinationsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useUser } from "@/context/UserContext";
import { ActivityIndicator, View } from "react-native";
import { useTheme } from "@/hooks/useTheme";

export interface TripData {
  id: string;
  departure: string;
  destination: string;
  thumbnail: string;
  driverName: string;
  departureDate: string;
  currentPassengers: number;
  minPassengers: number;
  maxPassengers: number;
  pricePerPerson: number;
  status: "recruiting" | "confirmed" | "cancelled" | "completed";
  contentId: string;
}

export type RootStackParamList = {
  Main: undefined;
  TripDetail: { tripId: string };
  TripBooking: { trip: TripData };
  DestinationDetail: { contentId: string };
  ThemeDestinations: { themeId: string };
  Login: undefined;
};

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
          <Stack.Screen
            name="Main"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TripDetail"
            component={TripDetailScreen}
            options={{
              headerTitle: "여행 상세",
            }}
          />
          <Stack.Screen
            name="TripBooking"
            component={TripBookingScreen}
            options={{
              headerTitle: "예약하기",
            }}
          />
          <Stack.Screen
            name="DestinationDetail"
            component={DestinationDetailScreen}
            options={{
              headerTitle: "여행지 정보",
            }}
          />
          <Stack.Screen
            name="ThemeDestinations"
            component={ThemeDestinationsScreen}
            options={{
              headerTitle: "테마별 여행지",
            }}
          />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}
