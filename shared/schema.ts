import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  username: varchar("username", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 20 }),
  isDriver: boolean("is_driver").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const trips = pgTable("trips", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  driverId: varchar("driver_id", { length: 50 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  driverName: varchar("driver_name", { length: 100 }).notNull(),
  departure: varchar("departure", { length: 100 }).notNull(),
  destination: varchar("destination", { length: 100 }).notNull(),
  destinationContentId: varchar("destination_content_id", { length: 50 }),
  thumbnail: text("thumbnail"),
  departureDate: timestamp("departure_date").notNull(),
  minPassengers: integer("min_passengers").notNull().default(4),
  maxPassengers: integer("max_passengers").notNull().default(20),
  currentPassengers: integer("current_passengers").notNull().default(0),
  pricePerPerson: integer("price_per_person").notNull(),
  description: text("description"),
  status: varchar("status", { length: 20 }).default("recruiting"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const bookings = pgTable("bookings", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  tripId: varchar("trip_id", { length: 50 }).notNull().references(() => trips.id, { onDelete: "cascade" }),
  userId: varchar("user_id", { length: 50 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  userName: varchar("user_name", { length: 100 }).notNull(),
  seats: integer("seats").notNull().default(1),
  totalPrice: integer("total_price").notNull(),
  status: varchar("status", { length: 20 }).default("confirmed"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueTripUser: unique().on(table.tripId, table.userId),
}));

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  name: true,
  phone: true,
  isDriver: true,
});

export const insertTripSchema = createInsertSchema(trips).omit({
  id: true,
  createdAt: true,
  currentPassengers: true,
  status: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  status: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertTrip = z.infer<typeof insertTripSchema>;
export type Trip = typeof trips.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookings.$inferSelect;
