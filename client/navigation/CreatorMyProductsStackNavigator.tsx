import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CreatorMyProductsScreen from "@/screens/CreatorMyProductsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type CreatorMyProductsStackParamList = {
  CreatorMyProducts: undefined;
};

const Stack = createNativeStackNavigator<CreatorMyProductsStackParamList>();

export default function CreatorMyProductsStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="CreatorMyProducts"
        component={CreatorMyProductsScreen}
        options={{ headerTitle: "내 상품" }}
      />
    </Stack.Navigator>
  );
}
