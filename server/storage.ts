import { eq, desc, sql, or } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  trips,
  bookings,
  tripStops,
  type User,
  type InsertUser,
  type Trip,
  type InsertTrip,
  type Booking,
  type InsertBooking,
  type TripStop,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getAvailableDrivers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUserDriverStatus(id: string, isDriver: boolean): Promise<User | undefined>;
  updateUserRole(id: string, role: string, isDriver: boolean): Promise<User | undefined>;

  getAllTrips(): Promise<Trip[]>;
  getTripById(id: string): Promise<Trip | undefined>;
  getTripByContentId(contentId: string): Promise<Trip | undefined>;
  getTripsByDriver(driverId: string): Promise<Trip[]>;
  getTripsByCreator(creatorId: string): Promise<Trip[]>;
  createTrip(trip: InsertTrip): Promise<Trip>;
  updateTripPassengers(id: string, change: number): Promise<Trip | undefined>;
  updateTripStatus(id: string, status: string): Promise<Trip | undefined>;
  assignDriver(tripId: string, driverId: string): Promise<Trip | undefined>;

  getAllBookings(): Promise<Booking[]>;
  getBookingById(id: string): Promise<Booking | undefined>;
  getBookingsByUser(userId: string): Promise<Booking[]>;
  getBookingsByTrip(tripId: string): Promise<Booking[]>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  cancelBooking(id: string): Promise<Booking | undefined>;

  getStopsByTrip(tripId: string): Promise<TripStop[]>;
  createTripStops(
    tripId: string,
    stops: { stopOrder: number; name: string; description?: string; thumbnail?: string }[]
  ): Promise<TripStop[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return user;
  }

  async getAvailableDrivers(): Promise<User[]> {
    return db
      .select()
      .from(users)
      .where(or(eq(users.role, "driver"), eq(users.isDriver, true)))
      .orderBy(desc(users.createdAt));
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserDriverStatus(id: string, isDriver: boolean): Promise<User | undefined> {
    const [user] = await db.update(users)
      .set({ isDriver })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserRole(id: string, role: string, isDriver: boolean): Promise<User | undefined> {
    const [user] = await db.update(users)
      .set({ role, isDriver })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getAllTrips(): Promise<Trip[]> {
    return db.select().from(trips).orderBy(desc(trips.createdAt));
  }

  async getTripById(id: string): Promise<Trip | undefined> {
    const [trip] = await db.select().from(trips).where(eq(trips.id, id)).limit(1);
    return trip;
  }

  async getTripByContentId(contentId: string): Promise<Trip | undefined> {
    const [trip] = await db.select().from(trips).where(eq(trips.destinationContentId, contentId)).limit(1);
    return trip;
  }

  async getTripsByDriver(driverId: string): Promise<Trip[]> {
    return db
      .select()
      .from(trips)
      .where(eq(trips.driverId, driverId))
      .orderBy(desc(trips.createdAt));
  }

  async getTripsByCreator(creatorId: string): Promise<Trip[]> {
    return db
      .select()
      .from(trips)
      .where(eq(trips.creatorId, creatorId))
      .orderBy(desc(trips.createdAt));
  }

  async createTrip(insertTrip: InsertTrip): Promise<Trip> {
    const [trip] = await db.insert(trips).values(insertTrip).returning();
    return trip;
  }

  async updateTripPassengers(id: string, change: number): Promise<Trip | undefined> {
    const [trip] = await db.update(trips)
      .set({
        currentPassengers: sql`${trips.currentPassengers} + ${change}`,
      })
      .where(eq(trips.id, id))
      .returning();

    if (!trip) return undefined;

    const nextPassengers = trip.currentPassengers;

    if (nextPassengers >= trip.minPassengers && trip.status === "recruiting") {
      return this.updateTripStatus(id, "confirmed_pending_driver");
    }

    if (nextPassengers < trip.minPassengers && trip.status === "confirmed_pending_driver") {
      return this.updateTripStatus(id, "recruiting");
    }

    return trip;
  }

  async updateTripStatus(id: string, status: string): Promise<Trip | undefined> {
    const [trip] = await db.update(trips)
      .set({ status })
      .where(eq(trips.id, id))
      .returning();
    return trip;
  }

  async assignDriver(tripId: string, driverId: string): Promise<Trip | undefined> {
    const driver = await this.getUser(driverId);
    if (!driver) return undefined;

    const [trip] = await db.update(trips)
      .set({
        driverId: driver.id,
        driverName: driver.name,
        status: "confirmed",
      })
      .where(eq(trips.id, tripId))
      .returning();

    return trip;
  }

  async getAllBookings(): Promise<Booking[]> {
    return db.select().from(bookings).orderBy(desc(bookings.createdAt));
  }

  async getBookingById(id: string): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    return booking;
  }

  async getBookingsByUser(userId: string): Promise<Booking[]> {
    return db.select().from(bookings).where(eq(bookings.userId, userId)).orderBy(desc(bookings.createdAt));
  }

  async getBookingsByTrip(tripId: string): Promise<(Booking & { userPhone?: string })[]> {
    const rows = await db
      .select({
        id: bookings.id,
        tripId: bookings.tripId,
        userId: bookings.userId,
        userName: bookings.userName,
        seats: bookings.seats,
        totalPrice: bookings.totalPrice,
        status: bookings.status,
        createdAt: bookings.createdAt,
        userPhone: users.phone,
      })
      .from(bookings)
      .leftJoin(users, eq(bookings.userId, users.id))
      .where(eq(bookings.tripId, tripId))
      .orderBy(desc(bookings.createdAt));

    return rows.map((r) => ({ ...r, userPhone: r.userPhone ?? undefined }));
  }

  async createBooking(insertBooking: InsertBooking): Promise<Booking> {
    const [booking] = await db.insert(bookings).values(insertBooking).returning();
    await this.updateTripPassengers(insertBooking.tripId, insertBooking.seats);
    return booking;
  }

  async cancelBooking(id: string): Promise<Booking | undefined> {
    const booking = await this.getBookingById(id);
    if (!booking) return undefined;

    const [cancelled] = await db.update(bookings)
      .set({ status: "cancelled" })
      .where(eq(bookings.id, id))
      .returning();

    if (cancelled) {
      await this.updateTripPassengers(booking.tripId, -booking.seats);
    }

    return cancelled;
  }

  async getStopsByTrip(tripId: string): Promise<TripStop[]> {
    return db.select().from(tripStops)
      .where(eq(tripStops.tripId, tripId))
      .orderBy(tripStops.stopOrder);
  }

  async createTripStops(
    tripId: string,
    stops: { stopOrder: number; name: string; description?: string; thumbnail?: string }[]
  ): Promise<TripStop[]> {
    if (stops.length === 0) return [];

    const values = stops.map((s) => ({
      tripId,
      stopOrder: s.stopOrder,
      name: s.name,
      description: s.description || null,
      thumbnail: s.thumbnail || null,
    }));

    return db.insert(tripStops).values(values).returning();
  }
}

export const storage = new DatabaseStorage();