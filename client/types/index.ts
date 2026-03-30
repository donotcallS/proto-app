export interface User {
  id: string;
  username: string;
  name: string;
  phone?: string;
  isDriver: boolean;
  role: "traveler" | "driver" | "creator";
  createdAt: string;
}

export interface ProductStop {
  id: string;
  productId: string;
  stopOrder: number;
  name: string;
  description?: string;
  thumbnail?: string;
  tourContentId?: string;
}

export interface Product {
  id: string;
  creatorId: string;
  creatorName: string;
  title: string;
  subtitle?: string;
  departureArea: string;
  destinationSummary: string;
  destinationContentId?: string;
  thumbnail?: string;
  description?: string;
  theme?: string;
  estimatedDuration?: string;
  departureDate: string;
  bookingDeadline: string;
  minPassengers: number;
  maxPassengers: number;
  currentPassengers: number;
  basePrice: number;
  status:
    | "recruiting"
    | "ready_for_assignment"
    | "assignment_pending"
    | "assigned"
    | "cancelled"
    | "completed"
    | "archived";
  assignedDriverId?: string | null;
  assignedDriverName?: string | null;
  createdAt: string;
  updatedAt: string;
  stops?: ProductStop[];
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
  creatorId?: string | null;
  productId?: string | null;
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
  productId: string;
  tripId?: string | null;
  userId: string;
  userName: string;
  userPhone?: string;
  seats: number;
  totalPrice: number;
  status: "pending" | "confirmed" | "cancelled";
  createdAt: string;
  product?: Product;
}

export interface TripAssignmentLog {
  id: string;
  productId: string;
  actorUserId?: string | null;
  actorName?: string | null;
  targetDriverId?: string | null;
  targetDriverName?: string | null;
  action: "assign_requested" | "assign_accepted" | "assign_rejected";
  note?: string | null;
  createdAt: string;
}

export interface Settlement {
  id: string;
  driverId: string;
  driverName: string;
  periodStart: string;
  periodEnd: string;
  grossAmount: number;
  platformFeeRate: number;
  platformFeeAmount: number;
  netAmount: number;
  tripCount: number;
  status: "pending" | "paid";
  paidAt?: string | null;
  createdAt: string;
}

export interface SettlementItem {
  id: string;
  settlementId: string;
  tripId: string;
  tripDate: string;
  routeSummary: string;
  passengers: number;
  grossAmount: number;
  feeAmount: number;
  netAmount: number;
  createdAt: string;
}

export interface CreateProductInput {
  creatorId: string;
  creatorName: string;
  title: string;
  subtitle?: string;
  departureArea: string;
  destinationSummary: string;
  destinationContentId?: string;
  thumbnail?: string;
  description?: string;
  theme?: string;
  estimatedDuration?: string;
  departureDate: string;
  minPassengers: number;
  maxPassengers: number;
  basePrice: number;
  status?: "recruiting" | "archived";
  stops?: {
    stopOrder: number;
    name: string;
    description?: string;
    thumbnail?: string;
    tourContentId?: string;
  }[];
}

export interface CreateTripInput {
  driverId: string;
  driverName: string;
  creatorId?: string;
  productId?: string;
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
  productId: string;
  userId: string;
  userName: string;
  seats: number;
  totalPrice: number;
}