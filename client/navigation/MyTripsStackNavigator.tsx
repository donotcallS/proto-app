import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MyTripsScreen from "@/screens/MyTripsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type MyTripsStackParamList = {
  MyTrips: undefined;
};

const Stack = createNativeStackNavigator<MyTripsStackParamList>();

export default function MyTripsStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="MyTrips"
        component={MyTripsScreen}
        options={{
          headerTitle: "내 여행",
        }}
      />
    </Stack.Navigator>
  );
}
