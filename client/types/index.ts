export interface User {
  id: string;
  username: string;
  name: string;
  phone?: string;
  isDriver: boolean;
  createdAt: string;
}

export interface Trip {
  id: string;
  driverId: string;
  driverName: string;
  departure: string;
  destination: string;
  destinationContentId?: string;
  thumbnail?: string;
  departureDate: string;
  pricePerPerson: number;
  minPassengers: number;
  maxPassengers: number;
  currentPassengers: number;
  description?: string;
  status: "recruiting" | "confirmed" | "cancelled" | "completed";
  createdAt: string;
}

export interface Booking {
  id: string;
  tripId: string;
  userId: string;
  userName: string;
  seats: number;
  totalPrice: number;
  status: "pending" | "confirmed" | "cancelled";
  createdAt: string;
  trip?: Trip;
}

export interface CreateTripInput {
  driverId: string;
  driverName: string;
  departure: string;
  destination: string;
  destinationContentId?: string;
  thumbnail?: string;
  departureDate: string;
  pricePerPerson: number;
  minPassengers: number;
  maxPassengers: number;
  description?: string;
}

export interface CreateBookingInput {
  tripId: string;
  userId: string;
  userName: string;
  seats: number;
  totalPrice: number;
}
