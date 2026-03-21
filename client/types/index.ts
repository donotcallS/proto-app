export interface User {
  id: string;
  username: string;
  name: string;
  phone?: string;
  isDriver: boolean;
  role: 'traveler' | 'driver' | 'creator';
  createdAt: string;
}

export interface TripStop {
  id: string;
  tripId: string;
  stopOrder: number;
  name: string;
  description?: string;
  thumbnail?: string;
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
  stops?: TripStop[];
}

export interface Booking {
  id: string;
  tripId: string;
  userId: string;
  userName: string;
  userPhone?: string;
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
  stops?: { stopOrder: number; name: string; description?: string; thumbnail?: string }[];
}

export interface CreateBookingInput {
  tripId: string;
  userId: string;
  userName: string;
  seats: number;
  totalPrice: number;
}
