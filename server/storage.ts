import { eq, desc, sql } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  products,
  productStops,
  trips,
  bookings,
  tripStops,
  tripAssignmentLogs,
  settlements,
  settlementItems,
  type User,
  type InsertUser,
  type Product,
  type InsertProduct,
  type ProductStop,
  type Trip,
  type InsertTrip,
  type Booking,
  type InsertBooking,
  type TripStop,
  type TripAssignmentLog,
  type Settlement,
  type SettlementItem,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getDriverUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUserDriverStatus(id: string, isDriver: boolean): Promise<User | undefined>;
  updateUserRole(id: string, role: string, isDriver: boolean): Promise<User | undefined>;

  getAllProducts(): Promise<Product[]>;
  getProductById(id: string): Promise<Product | undefined>;
  getProductsByCreator(creatorId: string): Promise<Product[]>;
  getProductsByAssignedDriver(driverId: string): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProductPassengers(id: string, change: number): Promise<Product | undefined>;
  requestDriverAssignment(
    productId: string,
    driverId: string,
    actorUserId?: string,
    actorName?: string
  ): Promise<Product | undefined>;
  acceptDriverAssignment(productId: string, driverId: string): Promise<{ product: Product; trip: Trip } | undefined>;
  rejectDriverAssignment(productId: string, driverId: string): Promise<Product | undefined>;
  getAssignmentLogsByProduct(productId: string): Promise<TripAssignmentLog[]>;
  getStopsByProduct(productId: string): Promise<ProductStop[]>;
  createProductStops(
    productId: string,
    stops: {
      stopOrder: number;
      name: string;
      description?: string;
      thumbnail?: string;
      tourContentId?: string;
    }[]
  ): Promise<ProductStop[]>;

  getAllTrips(): Promise<Trip[]>;
  getTripById(id: string): Promise<Trip | undefined>;
  getTripByContentId(contentId: string): Promise<Trip | undefined>;
  getTripsByDriver(driverId: string): Promise<Trip[]>;
  createTrip(trip: InsertTrip): Promise<Trip>;
  updateTripPassengers(id: string, change: number): Promise<Trip | undefined>;
  updateTripStatus(id: string, status: string): Promise<Trip | undefined>;

  getAllBookings(): Promise<Booking[]>;
  getBookingById(id: string): Promise<Booking | undefined>;
  getBookingsByUser(userId: string): Promise<Booking[]>;
  getBookingsByProduct(productId: string): Promise<(Booking & { userPhone?: string })[]>;
  getBookingsByTrip(tripId: string): Promise<(Booking & { userPhone?: string })[]>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  cancelBooking(id: string): Promise<Booking | undefined>;

  getStopsByTrip(tripId: string): Promise<TripStop[]>;
  createTripStops(
    tripId: string,
    stops: { stopOrder: number; name: string; description?: string; thumbnail?: string }[]
  ): Promise<TripStop[]>;

  getSettlementsByDriver(driverId: string): Promise<Settlement[]>;
  getSettlementItems(settlementId: string): Promise<SettlementItem[]>;
  generateSettlementForDriver(
    driverId: string,
    periodStart: string,
    periodEnd: string,
    platformFeeRate?: number
  ): Promise<{ settlement: Settlement; items: SettlementItem[] } | undefined>;
  markSettlementPaid(settlementId: string): Promise<Settlement | undefined>;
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

  async getDriverUsers(): Promise<User[]> {
    const rows = await db.select().from(users).orderBy(desc(users.createdAt));
    return rows.filter((u) => u.role === "driver" || u.isDriver === true);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserDriverStatus(id: string, isDriver: boolean): Promise<User | undefined> {
    const [user] = await db.update(users).set({ isDriver }).where(eq(users.id, id)).returning();
    return user;
  }

  async updateUserRole(id: string, role: string, isDriver: boolean): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ role, isDriver })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  private async createAssignmentLog(params: {
    productId: string;
    actorUserId?: string | null;
    actorName?: string | null;
    targetDriverId?: string | null;
    targetDriverName?: string | null;
    action: string;
    note?: string | null;
  }) {
    await db.insert(tripAssignmentLogs).values({
      productId: params.productId,
      actorUserId: params.actorUserId ?? null,
      actorName: params.actorName ?? null,
      targetDriverId: params.targetDriverId ?? null,
      targetDriverName: params.targetDriverName ?? null,
      action: params.action,
      note: params.note ?? null,
    });
  }

  private async refreshProductStatus(productId: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
    if (!product) return undefined;

    if (product.status === "completed" || product.status === "cancelled" || product.status === "archived") {
      return product;
    }

    const now = new Date();
    const bookingDeadline = new Date(product.bookingDeadline);

    let nextStatus = product.status;

    if (product.currentPassengers >= product.minPassengers) {
      if (product.assignedDriverId) {
        nextStatus = product.status === "assignment_pending" ? "assignment_pending" : "assigned";
      } else {
        nextStatus = "ready_for_assignment";
      }
    } else if (now > bookingDeadline) {
      nextStatus = "cancelled";
    } else {
      nextStatus = "recruiting";
    }

    if (nextStatus === product.status) return product;

    const [updated] = await db
      .update(products)
      .set({
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId))
      .returning();

    return updated;
  }

  async getAllProducts(): Promise<Product[]> {
    const rows = await db.select().from(products).orderBy(desc(products.createdAt));
    return Promise.all(rows.map((row) => this.refreshProductStatus(row.id).then((p) => p ?? row)));
  }

  async getProductById(id: string): Promise<Product | undefined> {
    return this.refreshProductStatus(id);
  }

  async getProductsByCreator(creatorId: string): Promise<Product[]> {
    const rows = await db
      .select()
      .from(products)
      .where(eq(products.creatorId, creatorId))
      .orderBy(desc(products.createdAt));

    return Promise.all(rows.map((row) => this.refreshProductStatus(row.id).then((p) => p ?? row)));
  }

  async getProductsByAssignedDriver(driverId: string): Promise<Product[]> {
    const rows = await db
      .select()
      .from(products)
      .where(eq(products.assignedDriverId, driverId))
      .orderBy(desc(products.updatedAt));

    return Promise.all(rows.map((row) => this.refreshProductStatus(row.id).then((p) => p ?? row)));
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const departureDate = new Date(insertProduct.departureDate);
    const bookingDeadline = insertProduct.bookingDeadline
      ? new Date(insertProduct.bookingDeadline)
      : new Date(departureDate.getTime() - 3 * 24 * 60 * 60 * 1000);

    const [product] = await db
      .insert(products)
      .values({
        ...insertProduct,
        departureDate: departureDate.toISOString(),
        bookingDeadline: bookingDeadline.toISOString(),
      })
      .returning();

    return product;
  }

  async updateProductPassengers(id: string, change: number): Promise<Product | undefined> {
    const [updated] = await db
      .update(products)
      .set({
        currentPassengers: sql`${products.currentPassengers} + ${change}`,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning();

    if (!updated) return undefined;
    return this.refreshProductStatus(id);
  }

  async requestDriverAssignment(
    productId: string,
    driverId: string,
    actorUserId?: string,
    actorName?: string
  ): Promise<Product | undefined> {
    const product = await this.getProductById(productId);
    if (!product) return undefined;

    const driver = await this.getUser(driverId);
    if (!driver || (!driver.isDriver && driver.role !== "driver")) {
      return undefined;
    }

    if (product.status !== "ready_for_assignment") {
      return undefined;
    }

    const [updated] = await db
      .update(products)
      .set({
        assignedDriverId: driver.id,
        assignedDriverName: driver.name,
        status: "assignment_pending",
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId))
      .returning();

    await this.createAssignmentLog({
      productId,
      actorUserId,
      actorName,
      targetDriverId: driver.id,
      targetDriverName: driver.name,
      action: "assign_requested",
    });

    return updated;
  }

  private async createOrSyncTripFromProduct(product: Product, driver: User): Promise<Trip> {
    const [existingTrip] = await db
      .select()
      .from(trips)
      .where(eq(trips.productId, product.id))
      .limit(1);

    if (existingTrip) {
      const [updatedTrip] = await db
        .update(trips)
        .set({
          driverId: driver.id,
          driverName: driver.name,
          creatorId: product.creatorId,
          departure: product.departureArea,
          destination: product.destinationSummary,
          destinationContentId: product.destinationContentId ?? null,
          thumbnail: product.thumbnail ?? null,
          departureDate: product.departureDate,
          minPassengers: product.minPassengers,
          maxPassengers: product.maxPassengers,
          currentPassengers: product.currentPassengers,
          pricePerPerson: product.basePrice,
          description: product.description ?? null,
          status: product.currentPassengers >= product.minPassengers ? "confirmed" : "recruiting",
        })
        .where(eq(trips.id, existingTrip.id))
        .returning();

      await db
        .update(bookings)
        .set({ tripId: updatedTrip.id })
        .where(eq(bookings.productId, product.id));

      return updatedTrip;
    }

    const [trip] = await db
      .insert(trips)
      .values({
        driverId: driver.id,
        driverName: driver.name,
        creatorId: product.creatorId,
        productId: product.id,
        departure: product.departureArea,
        destination: product.destinationSummary,
        destinationContentId: product.destinationContentId ?? undefined,
        thumbnail: product.thumbnail ?? undefined,
        departureDate: product.departureDate,
        minPassengers: product.minPassengers,
        maxPassengers: product.maxPassengers,
        currentPassengers: product.currentPassengers,
        pricePerPerson: product.basePrice,
        description: product.description ?? undefined,
      })
      .returning();

    const stops = await this.getStopsByProduct(product.id);
    if (stops.length > 0) {
      await this.createTripStops(
        trip.id,
        stops.map((s) => ({
          stopOrder: s.stopOrder,
          name: s.name,
          description: s.description ?? undefined,
          thumbnail: s.thumbnail ?? undefined,
        }))
      );
    }

    if (product.currentPassengers >= product.minPassengers) {
      await this.updateTripStatus(trip.id, "confirmed");
    }

    await db
      .update(bookings)
      .set({ tripId: trip.id })
      .where(eq(bookings.productId, product.id));

    const [finalTrip] = await db.select().from(trips).where(eq(trips.id, trip.id)).limit(1);
    return finalTrip;
  }

  async acceptDriverAssignment(productId: string, driverId: string): Promise<{ product: Product; trip: Trip } | undefined> {
    const product = await this.getProductById(productId);
    if (!product) return undefined;
    if (product.assignedDriverId !== driverId || product.status !== "assignment_pending") {
      return undefined;
    }

    const driver = await this.getUser(driverId);
    if (!driver) return undefined;

    const [updatedProduct] = await db
      .update(products)
      .set({
        status: "assigned",
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId))
      .returning();

    const trip = await this.createOrSyncTripFromProduct(updatedProduct, driver);

    await this.createAssignmentLog({
      productId,
      actorUserId: driver.id,
      actorName: driver.name,
      targetDriverId: driver.id,
      targetDriverName: driver.name,
      action: "assign_accepted",
    });

    return {
      product: updatedProduct,
      trip,
    };
  }

  async rejectDriverAssignment(productId: string, driverId: string): Promise<Product | undefined> {
    const product = await this.getProductById(productId);
    if (!product) return undefined;
    if (product.assignedDriverId !== driverId || product.status !== "assignment_pending") {
      return undefined;
    }

    const driver = await this.getUser(driverId);

    const [updated] = await db
      .update(products)
      .set({
        assignedDriverId: null,
        assignedDriverName: null,
        status: "ready_for_assignment",
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId))
      .returning();

    await this.createAssignmentLog({
      productId,
      actorUserId: driver?.id ?? null,
      actorName: driver?.name ?? null,
      targetDriverId: driver?.id ?? null,
      targetDriverName: driver?.name ?? null,
      action: "assign_rejected",
    });

    return updated;
  }

  async getAssignmentLogsByProduct(productId: string): Promise<TripAssignmentLog[]> {
    return db
      .select()
      .from(tripAssignmentLogs)
      .where(eq(tripAssignmentLogs.productId, productId))
      .orderBy(desc(tripAssignmentLogs.createdAt));
  }

  async getStopsByProduct(productId: string): Promise<ProductStop[]> {
    return db
      .select()
      .from(productStops)
      .where(eq(productStops.productId, productId))
      .orderBy(productStops.stopOrder);
  }

  async createProductStops(
    productId: string,
    stops: {
      stopOrder: number;
      name: string;
      description?: string;
      thumbnail?: string;
      tourContentId?: string;
    }[]
  ): Promise<ProductStop[]> {
    if (stops.length === 0) return [];

    const values = stops.map((s) => ({
      productId,
      stopOrder: s.stopOrder,
      name: s.name,
      description: s.description || null,
      thumbnail: s.thumbnail || null,
      tourContentId: s.tourContentId || null,
    }));

    return db.insert(productStops).values(values).returning();
  }

  async getAllTrips(): Promise<Trip[]> {
    return db.select().from(trips).orderBy(desc(trips.createdAt));
  }

  async getTripById(id: string): Promise<Trip | undefined> {
    const [trip] = await db.select().from(trips).where(eq(trips.id, id)).limit(1);
    return trip;
  }

  async getTripByContentId(contentId: string): Promise<Trip | undefined> {
    const [trip] = await db
      .select()
      .from(trips)
      .where(eq(trips.destinationContentId, contentId))
      .limit(1);
    return trip;
  }

  async getTripsByDriver(driverId: string): Promise<Trip[]> {
    return db.select().from(trips).where(eq(trips.driverId, driverId)).orderBy(desc(trips.createdAt));
  }

  async createTrip(insertTrip: InsertTrip): Promise<Trip> {
    const [trip] = await db.insert(trips).values(insertTrip).returning();
    return trip;
  }

  async updateTripPassengers(id: string, change: number): Promise<Trip | undefined> {
    const [trip] = await db
      .update(trips)
      .set({
        currentPassengers: sql`${trips.currentPassengers} + ${change}`,
      })
      .where(eq(trips.id, id))
      .returning();

    if (trip && trip.currentPassengers >= trip.minPassengers && trip.status === "recruiting") {
      return this.updateTripStatus(id, "confirmed");
    }
    return trip;
  }

  async updateTripStatus(id: string, status: string): Promise<Trip | undefined> {
    const [trip] = await db.update(trips).set({ status }).where(eq(trips.id, id)).returning();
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

  async getBookingsByProduct(productId: string): Promise<(Booking & { userPhone?: string })[]> {
    const rows = await db
      .select({
        id: bookings.id,
        productId: bookings.productId,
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
      .where(eq(bookings.productId, productId))
      .orderBy(desc(bookings.createdAt));

    return rows.map((r) => ({ ...r, userPhone: r.userPhone ?? undefined }));
  }

  async getBookingsByTrip(tripId: string): Promise<(Booking & { userPhone?: string })[]> {
    const rows = await db
      .select({
        id: bookings.id,
        productId: bookings.productId,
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
    await this.updateProductPassengers(insertBooking.productId, insertBooking.seats);
    return booking;
  }

  async cancelBooking(id: string): Promise<Booking | undefined> {
    const booking = await this.getBookingById(id);
    if (!booking) return undefined;

    const [cancelled] = await db
      .update(bookings)
      .set({ status: "cancelled" })
      .where(eq(bookings.id, id))
      .returning();

    if (cancelled) {
      await this.updateProductPassengers(booking.productId, -booking.seats);
    }

    return cancelled;
  }

  async getStopsByTrip(tripId: string): Promise<TripStop[]> {
    return db.select().from(tripStops).where(eq(tripStops.tripId, tripId)).orderBy(tripStops.stopOrder);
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

  async getSettlementsByDriver(driverId: string): Promise<Settlement[]> {
    return db
      .select()
      .from(settlements)
      .where(eq(settlements.driverId, driverId))
      .orderBy(desc(settlements.createdAt));
  }

  async getSettlementItems(settlementId: string): Promise<SettlementItem[]> {
    return db
      .select()
      .from(settlementItems)
      .where(eq(settlementItems.settlementId, settlementId))
      .orderBy(desc(settlementItems.tripDate));
  }

  async generateSettlementForDriver(
    driverId: string,
    periodStart: string,
    periodEnd: string,
    platformFeeRate: number = 10
  ): Promise<{ settlement: Settlement; items: SettlementItem[] } | undefined> {
    const driver = await this.getUser(driverId);
    if (!driver) return undefined;

    const driverTrips = await this.getTripsByDriver(driverId);
    const settledTripRows = await db.select({ tripId: settlementItems.tripId }).from(settlementItems);
    const settledTripIds = new Set(settledTripRows.map((row) => row.tripId));

    const start = new Date(periodStart);
    const end = new Date(periodEnd);

    const targetTrips = driverTrips.filter((trip) => {
      if (trip.status !== "completed") return false;
      if (settledTripIds.has(trip.id)) return false;
      const tripDate = new Date(trip.departureDate);
      return tripDate >= start && tripDate <= end;
    });

    if (targetTrips.length === 0) return undefined;

    const itemsPayload = targetTrips.map((trip) => {
      const grossAmount = trip.pricePerPerson * trip.currentPassengers;
      const feeAmount = Math.round((grossAmount * platformFeeRate) / 100);
      const netAmount = grossAmount - feeAmount;

      return {
        tripId: trip.id,
        tripDate: trip.departureDate,
        routeSummary: `${trip.departure} → ${trip.destination}`,
        passengers: trip.currentPassengers,
        grossAmount,
        feeAmount,
        netAmount,
      };
    });

    const grossAmount = itemsPayload.reduce((sum, item) => sum + item.grossAmount, 0);
    const platformFeeAmount = itemsPayload.reduce((sum, item) => sum + item.feeAmount, 0);
    const netAmount = itemsPayload.reduce((sum, item) => sum + item.netAmount, 0);

    const [settlement] = await db
      .insert(settlements)
      .values({
        driverId: driver.id,
        driverName: driver.name,
        periodStart,
        periodEnd,
        grossAmount,
        platformFeeRate,
        platformFeeAmount,
        netAmount,
        tripCount: itemsPayload.length,
        status: "pending",
      })
      .returning();

    const createdItems = await db
      .insert(settlementItems)
      .values(
        itemsPayload.map((item) => ({
          settlementId: settlement.id,
          tripId: item.tripId,
          tripDate: item.tripDate,
          routeSummary: item.routeSummary,
          passengers: item.passengers,
          grossAmount: item.grossAmount,
          feeAmount: item.feeAmount,
          netAmount: item.netAmount,
        }))
      )
      .returning();

    return {
      settlement,
      items: createdItems,
    };
  }

  async markSettlementPaid(settlementId: string): Promise<Settlement | undefined> {
    const [settlement] = await db
      .update(settlements)
      .set({
        status: "paid",
        paidAt: new Date(),
      })
      .where(eq(settlements.id, settlementId))
      .returning();

    return settlement;
  }
}

export const storage = new DatabaseStorage();