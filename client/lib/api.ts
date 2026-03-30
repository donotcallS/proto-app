import { apiRequest, getApiUrl } from "./query-client";
import {
  User,
  Product,
  Trip,
  Booking,
  TripAssignmentLog,
  Settlement,
  SettlementItem,
  CreateProductInput,
  CreateTripInput,
  CreateBookingInput,
} from "@/types";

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

  async getDrivers(): Promise<User[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL("/api/users/drivers", baseUrl), { credentials: "include" });
    const json: ApiResponse<User[]> = await res.json();
    return json.data || [];
  },
};

export const productApi = {
  async getAll(): Promise<Product[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL("/api/products", baseUrl), { credentials: "include" });
    const json: ApiResponse<Product[]> = await res.json();
    return json.data || [];
  },

  async getByCreator(creatorId: string): Promise<Product[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/products/creator/${creatorId}`, baseUrl), {
      credentials: "include",
    });
    const json: ApiResponse<Product[]> = await res.json();
    return json.data || [];
  },

  async getByAssignedDriver(driverId: string): Promise<Product[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/products/driver/${driverId}`, baseUrl), {
      credentials: "include",
    });
    const json: ApiResponse<Product[]> = await res.json();
    return json.data || [];
  },

  async getById(id: string): Promise<Product | null> {
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL(`/api/products/${id}`, baseUrl), { credentials: "include" });
      if (!res.ok) return null;
      const json: ApiResponse<Product> = await res.json();
      return json.data || null;
    } catch {
      return null;
    }
  },

  async getLogs(productId: string): Promise<TripAssignmentLog[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/products/${productId}/logs`, baseUrl), {
      credentials: "include",
    });
    const json: ApiResponse<TripAssignmentLog[]> = await res.json();
    return json.data || [];
  },

  async create(input: CreateProductInput): Promise<Product> {
    const res = await apiRequest("POST", "/api/products", input);
    const json: ApiResponse<Product> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to create product");
    return json.data;
  },

  async assignDriver(productId: string, driverId: string, actorUserId?: string, actorName?: string): Promise<Product> {
    const res = await apiRequest("PATCH", `/api/products/${productId}/assign-driver`, {
      driverId,
      actorUserId,
      actorName,
    });
    const json: ApiResponse<Product> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to assign driver");
    return json.data;
  },

  async acceptAssignment(productId: string, driverId: string): Promise<{ product: Product; trip: Trip }> {
    const res = await apiRequest("PATCH", `/api/products/${productId}/accept-assignment`, { driverId });
    const json: ApiResponse<{ product: Product; trip: Trip }> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to accept assignment");
    return json.data;
  },

  async rejectAssignment(productId: string, driverId: string): Promise<Product> {
    const res = await apiRequest("PATCH", `/api/products/${productId}/reject-assignment`, { driverId });
    const json: ApiResponse<Product> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to reject assignment");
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

  async create(input: CreateTripInput): Promise<Trip> {
    const res = await apiRequest("POST", "/api/trips", input);
    const json: ApiResponse<Trip> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to create trip");
    return json.data;
  },

  async updateStatus(tripId: string, status: "recruiting" | "confirmed" | "completed" | "cancelled"): Promise<Trip> {
    const res = await apiRequest("PATCH", `/api/trips/${tripId}/status`, { status });
    const json: ApiResponse<Trip> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to update trip status");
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

  async getByProduct(productId: string): Promise<Booking[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/bookings/product/${productId}`, baseUrl), {
      credentials: "include",
    });
    const json: ApiResponse<Booking[]> = await res.json();
    return json.data || [];
  },

  async getByTrip(tripId: string): Promise<Booking[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/bookings/trip/${tripId}`, baseUrl), {
      credentials: "include",
    });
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

export const settlementApi = {
  async getByDriver(driverId: string): Promise<Settlement[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/settlements/driver/${driverId}`, baseUrl), {
      credentials: "include",
    });
    const json: ApiResponse<Settlement[]> = await res.json();
    return json.data || [];
  },

  async getItems(settlementId: string): Promise<SettlementItem[]> {
    const baseUrl = getApiUrl();
    const res = await fetch(new URL(`/api/settlements/${settlementId}/items`, baseUrl), {
      credentials: "include",
    });
    const json: ApiResponse<SettlementItem[]> = await res.json();
    return json.data || [];
  },

  async generate(driverId: string, periodStart: string, periodEnd: string, platformFeeRate: number = 10) {
    const res = await apiRequest("POST", "/api/settlements/generate", {
      driverId,
      periodStart,
      periodEnd,
      platformFeeRate,
    });
    const json: ApiResponse<{ settlement: Settlement; items: SettlementItem[] }> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to generate settlement");
    return json.data;
  },

  async markPaid(settlementId: string): Promise<Settlement> {
    const res = await apiRequest("PATCH", `/api/settlements/${settlementId}/pay`, {});
    const json: ApiResponse<Settlement> = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || "Failed to mark settlement paid");
    return json.data;
  },
};