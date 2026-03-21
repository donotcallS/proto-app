import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MyTripsScreen from "@/screens/MyTripsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useUser } from "@/context/UserContext";

export type MyTripsStackParamList = {
  MyTrips: undefined;
};

const Stack = createNativeStackNavigator<MyTripsStackParamList>();

export default function MyTripsStackNavigator() {
  const screenOptions = useScreenOptions();
  const { user } = useUser();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="MyTrips"
        component={MyTripsScreen}
        options={{
          headerTitle: user?.role === 'driver' ? "내 운행" : "내 여행",
        }}
      />
    </Stack.Navigator>
  );
}
