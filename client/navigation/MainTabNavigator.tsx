import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet } from "react-native";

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

function TabBarBackground({ isDark }: { isDark: boolean }) {
  if (Platform.OS !== "ios") return null;
  return (
    <BlurView
      intensity={100}
      tint={isDark ? "dark" : "light"}
      style={StyleSheet.absoluteFill}
    />
  );
}

function useTabOptions() {
  const { theme, isDark } = useTheme();
  return {
    tabBarActiveTintColor: theme.tabIconSelected,
    tabBarInactiveTintColor: theme.tabIconDefault,
    tabBarStyle: {
      position: "absolute" as const,
      backgroundColor: Platform.select({
        ios: "transparent",
        android: theme.backgroundRoot,
      }),
      borderTopWidth: 0,
      elevation: 0,
    },
    tabBarBackground: () => <TabBarBackground isDark={isDark} />,
    headerShown: false,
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
