import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User } from "@/types";
import { userStorage, initializeSampleData } from "@/lib/storage";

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
        const savedUser = await userStorage.get();
        setUser(savedUser);
        await initializeSampleData();
      } catch (error) {
        console.error("Failed to load user:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (name: string, isDriver: boolean) => {
    const newUser = await userStorage.createUser(name, isDriver);
    setUser(newUser);
  };

  const logout = async () => {
    await userStorage.clear();
    setUser(null);
  };

  const toggleDriverMode = async () => {
    if (user) {
      const updatedUser = await userStorage.updateDriverStatus(!user.isDriver);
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
