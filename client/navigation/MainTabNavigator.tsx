import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { StyleSheet } from "react-native";

import HomeStackNavigator from "@/navigation/HomeStackNavigator";
import SearchStackNavigator from "@/navigation/SearchStackNavigator";
import MyTripsStackNavigator from "@/navigation/MyTripsStackNavigator";
import ProfileStackNavigator from "@/navigation/ProfileStackNavigator";
import CreateTripStackNavigator from "@/navigation/CreateTripStackNavigator";
import DriverHomeStackNavigator from "@/navigation/DriverHomeStackNavigator";
import DriverMyTripsStackNavigator from "@/navigation/DriverMyTripsStackNavigator";
import DriverSettlementStackNavigator from "@/navigation/DriverSettlementStackNavigator";
import CreatorMyProductsStackNavigator from "@/navigation/CreatorMyProductsStackNavigator";

import { useTheme } from "@/hooks/useTheme";
import { useUser } from "@/context/UserContext";

const Tab = createBottomTabNavigator();

function useTabOptions() {
  const { theme } = useTheme();

  return {
    headerShown: false,

    tabBarActiveTintColor: theme.primary,
    tabBarInactiveTintColor: theme.textSecondary,

    tabBarStyle: {
      backgroundColor: "#ffffff",
      borderTopWidth: 1,
      borderTopColor: "#e5e7eb",
      height: 64,
      paddingTop: 8,
      paddingBottom: 8,
      elevation: 12,
      shadowColor: "#000",
      shadowOpacity: 0.06,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: -2 },
    },

    tabBarLabelStyle: {
      fontSize: 11,
      fontWeight: "600" as const,
      marginBottom: 2,
    },

    tabBarIconStyle: {
      marginTop: 2,
    },

    tabBarHideOnKeyboard: true,
  };
}

function DriverTabNavigator() {
  const opts = useTabOptions();
  return (
    <Tab.Navigator initialRouteName="DriverHomeTab" screenOptions={opts}>
      <Tab.Screen
        name="DriverHomeTab"
        component={DriverHomeStackNavigator}
        options={{
          title: "홈",
          tabBarIcon: ({ color, size }) => <Feather name="home" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="DriverMyTripsTab"
        component={DriverMyTripsStackNavigator}
        options={{
          title: "내 운행",
          tabBarIcon: ({ color, size }) => <Feather name="calendar" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="DriverSettlementTab"
        component={DriverSettlementStackNavigator}
        options={{
          title: "정산",
          tabBarIcon: ({ color, size }) => <Feather name="dollar-sign" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{
          title: "내 정보",
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

function CreatorTabNavigator() {
  const opts = useTabOptions();
  return (
    <Tab.Navigator initialRouteName="HomeTab" screenOptions={opts}>
      <Tab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{
          title: "홈",
          tabBarIcon: ({ color, size }) => <Feather name="home" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="CreatorMyProductsTab"
        component={CreatorMyProductsStackNavigator}
        options={{
          title: "내 상품",
          tabBarIcon: ({ color, size }) => <Feather name="package" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="CreateTripTab"
        component={CreateTripStackNavigator}
        options={{
          title: "상품 등록",
          tabBarIcon: ({ color, size }) => <Feather name="plus-circle" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{
          title: "내 정보",
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

function TravelerTabNavigator() {
  const opts = useTabOptions();
  return (
    <Tab.Navigator initialRouteName="HomeTab" screenOptions={opts}>
      <Tab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{
          title: "홈",
          tabBarIcon: ({ color, size }) => <Feather name="home" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="SearchTab"
        component={SearchStackNavigator}
        options={{
          title: "검색",
          tabBarIcon: ({ color, size }) => <Feather name="search" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="MyTripsTab"
        component={MyTripsStackNavigator}
        options={{
          title: "내 여행",
          tabBarIcon: ({ color, size }) => <Feather name="calendar" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{
          title: "내 정보",
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function MainTabNavigator() {
  const { user } = useUser();
  const role = user?.role || (user?.isDriver ? 'driver' : 'traveler');

  if (role === 'driver') return <DriverTabNavigator />;
  if (role === 'creator') return <CreatorTabNavigator />;
  return <TravelerTabNavigator />;
}
