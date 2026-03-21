import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DriverHomeScreen from "@/screens/DriverHomeScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type DriverHomeStackParamList = {
  DriverHome: undefined;
};

const Stack = createNativeStackNavigator<DriverHomeStackParamList>();

export default function DriverHomeStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="DriverHome"
        component={DriverHomeScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}
