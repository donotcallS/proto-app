import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CreateTripScreen from "@/screens/CreateTripScreen";
import CreateProductScreen from "@/screens/CreateProductScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useUser } from "@/context/UserContext";

export type CreateTripStackParamList = {
  CreateTrip: undefined;
};

const Stack = createNativeStackNavigator<CreateTripStackParamList>();

export default function CreateTripStackNavigator() {
  const screenOptions = useScreenOptions();
  const { user } = useUser();
  const isCreator = user?.role === "creator";

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="CreateTrip"
        component={isCreator ? CreateProductScreen : CreateTripScreen}
        options={{
          headerTitle: isCreator ? "상품 등록" : "운행 등록",
        }}
      />
    </Stack.Navigator>
  );
}