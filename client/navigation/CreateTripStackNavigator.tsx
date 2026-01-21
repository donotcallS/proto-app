import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CreateTripScreen from "@/screens/CreateTripScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type CreateTripStackParamList = {
  CreateTrip: undefined;
};

const Stack = createNativeStackNavigator<CreateTripStackParamList>();

export default function CreateTripStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="CreateTrip"
        component={CreateTripScreen}
        options={{
          headerTitle: "운행 등록",
        }}
      />
    </Stack.Navigator>
  );
}
