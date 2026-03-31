import { apiRequest, getApiUrl } from "./query-client";
import { User, Trip, Booking, CreateTripInput, CreateBookingInput } from "@/types";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export const userApi = {
  async createOrLogin(username: string, name: string, role: "traveler" | "driver" | "creator"): Promise<User> {
    const isDriver = role === "driver";
    const res = await apiRequest("POST", "/api/users", { username, name, isDriver, role });
    const json: ApiResponse<User> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to create user");
    return json.data;
  },

  async getById(id: string): Promise<User | null> {
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL(`/api/users/${id}`, baseUrl), { credentials: "include" });
      if (!res.ok) return null;
      const json: ApiResponse<User> = await res.json();
      return json.data || null;
    } catch {
      return null;
    }
  },

  async getByUsername(username: string): Promise<User | null> {
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL(`/api/users/username/${username}`, baseUrl), { credentials: "include" });
      if (!res.ok) return null;
      const json: ApiResponse<User> = await res.json();
      return json.data || null;
    } catch {
      return null;
    }
  },

  async updateDriverStatus(id: string, isDriver: boolean): Promise<User> {
    const res = await apiRequest("PATCH", `/api/users/${id}/driver`, { isDriver });
    const json: ApiResponse<User> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to update user");
    return json.data;
  },
};

export const tripApi = {
  async getAll(): Promise<Trip[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL("/api/trips", baseUrl), { credentials: "include" });
    const json: ApiResponse<Trip[]> = await res.json();
    return json.data || [];
  },

  async getById(id: string): Promise<Trip | null> {
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL(`/api/trips/${id}`, baseUrl), { credentials: "include" });
      if (!res.ok) return null;
      const json: ApiResponse<Trip> = await res.json();
      return json.data || null;
    } catch {
      return null;
    }
  },

  async getByDriver(driverId: string): Promise<Trip[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/trips/driver/${driverId}`, baseUrl), { credentials: "include" });
    const json: ApiResponse<Trip[]> = await res.json();
    return json.data || [];
  },

  async getByCreator(creatorId: string): Promise<Trip[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/trips/creator/${creatorId}`, baseUrl), { credentials: "include" });
    const json: ApiResponse<Trip[]> = await res.json();
    return json.data || [];
  },

  async getAvailableDrivers(): Promise<User[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/trips/drivers/available`, baseUrl), { credentials: "include" });
    const json: ApiResponse<User[]> = await res.json();
    return json.data || [];
  },

  async create(input: CreateTripInput): Promise<Trip> {
    const res = await apiRequest("POST", "/api/trips", input);
    const json: ApiResponse<Trip> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to create trip");
    return json.data;
  },

  async assignDriver(tripId: string, driverId: string): Promise<Trip> {
    const res = await apiRequest("PATCH", `/api/trips/${tripId}/assign-driver`, { driverId });
    const json: ApiResponse<Trip> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to assign driver");
    return json.data;
  },
};

export const bookingApi = {
  async getByUser(userId: string): Promise<Booking[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/bookings/user/${userId}`, baseUrl), { credentials: "include" });
    const json: ApiResponse<Booking[]> = await res.json();
    return json.data || [];
  },

  async getByTrip(tripId: string): Promise<Booking[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/bookings/trip/${tripId}`, baseUrl), { credentials: "include" });
    const json: ApiResponse<Booking[]> = await res.json();
    return json.data || [];
  },

  async create(input: CreateBookingInput): Promise<Booking> {
    const res = await apiRequest("POST", "/api/bookings", input);
    const json: ApiResponse<Booking> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to create booking");
    return json.data;
  },

  async cancel(id: string): Promise<Booking> {
    const res = await apiRequest("PATCH", `/api/bookings/${id}/cancel`, {});
    const json: ApiResponse<Booking> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to cancel booking");
    return json.data;
  },
};