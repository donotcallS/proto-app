import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { User } from "@/types";
import { userApi } from "@/lib/api";

const USER_STORAGE_KEY = "sopoong_user_id";

interface UserContextType {
  user: User | null;
  isLoading: boolean;
  login: (name: string, isDriver: boolean) => Promise<void>;
  logout: () => Promise<void>;
  toggleDriverMode: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const savedUserId = await AsyncStorage.getItem(USER_STORAGE_KEY);
        if (savedUserId) {
          const serverUser = await userApi.getById(savedUserId);
          if (serverUser) {
            setUser(serverUser);
          } else {
            await AsyncStorage.removeItem(USER_STORAGE_KEY);
          }
        }
      } catch (error) {
        console.error("Failed to load user:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (name: string, isDriver: boolean) => {
    const username = name.toLowerCase().replace(/\s/g, "_");
    const newUser = await userApi.createOrLogin(username, name, isDriver);
    await AsyncStorage.setItem(USER_STORAGE_KEY, newUser.id);
    setUser(newUser);
  };

  const logout = async () => {
    await AsyncStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  };

  const toggleDriverMode = async () => {
    if (user) {
      const updatedUser = await userApi.updateDriverStatus(user.id, !user.isDriver);
      setUser(updatedUser);
    }
  };

  return (
    <UserContext.Provider value={{ user, isLoading, login, logout, toggleDriverMode }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
