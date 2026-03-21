import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DriverMyTripsScreen from "@/screens/DriverMyTripsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type DriverMyTripsStackParamList = {
  DriverMyTrips: undefined;
};

const Stack = createNativeStackNavigator<DriverMyTripsStackParamList>();

export default function DriverMyTripsStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="DriverMyTrips"
        component={DriverMyTripsScreen}
        options={{ headerTitle: "내 운행" }}
      />
    </Stack.Navigator>
  );
}
