import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DriverSettlementScreen from "@/screens/DriverSettlementScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type DriverSettlementStackParamList = {
  DriverSettlement: undefined;
};

const Stack = createNativeStackNavigator<DriverSettlementStackParamList>();

export default function DriverSettlementStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="DriverSettlement"
        component={DriverSettlementScreen}
        options={{ headerTitle: "정산" }}
      />
    </Stack.Navigator>
  );
}
