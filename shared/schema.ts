import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  integer,
  timestamp,
  boolean,
  unique,
  jsonb,
} from "drizzle-orm/pg-core";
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
  role: varchar("role", { length: 20 }).default("traveler"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const products = pgTable("products", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  creatorId: varchar("creator_id", { length: 50 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  creatorName: varchar("creator_name", { length: 100 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  subtitle: varchar("subtitle", { length: 200 }),
  departureArea: varchar("departure_area", { length: 100 }).notNull(),
  destinationSummary: varchar("destination_summary", { length: 150 }).notNull(),
  destinationContentId: varchar("destination_content_id", { length: 50 }),
  thumbnail: text("thumbnail"),
  description: text("description"),
  theme: varchar("theme", { length: 50 }),
  estimatedDuration: varchar("estimated_duration", { length: 50 }),
  departureDate: varchar("departure_date", { length: 100 }).notNull(),
  bookingDeadline: varchar("booking_deadline", { length: 100 }).notNull(),
  minPassengers: integer("min_passengers").notNull().default(4),
  maxPassengers: integer("max_passengers").notNull().default(20),
  currentPassengers: integer("current_passengers").notNull().default(0),
  basePrice: integer("base_price").notNull(),
  status: varchar("status", { length: 30 }).notNull().default("recruiting"),
  assignedDriverId: varchar("assigned_driver_id", { length: 50 }).references(
    () => users.id,
    { onDelete: "set null" }
  ),
  assignedDriverName: varchar("assigned_driver_name", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const productStops = pgTable("product_stops", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  productId: varchar("product_id", { length: 50 })
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  stopOrder: integer("stop_order").notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description"),
  thumbnail: text("thumbnail"),
  tourContentId: varchar("tour_content_id", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const trips = pgTable("trips", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  driverId: varchar("driver_id", { length: 50 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  driverName: varchar("driver_name", { length: 100 }).notNull(),
  creatorId: varchar("creator_id", { length: 50 }).references(() => users.id, {
    onDelete: "set null",
  }),
  productId: varchar("product_id", { length: 50 }).references(() => products.id, {
    onDelete: "set null",
  }),
  departure: varchar("departure", { length: 100 }).notNull(),
  destination: varchar("destination", { length: 100 }).notNull(),
  destinationContentId: varchar("destination_content_id", { length: 50 }),
  thumbnail: text("thumbnail"),
  departureDate: varchar("departure_date", { length: 100 }).notNull(),
  minPassengers: integer("min_passengers").notNull().default(4),
  maxPassengers: integer("max_passengers").notNull().default(20),
  currentPassengers: integer("current_passengers").notNull().default(0),
  pricePerPerson: integer("price_per_person").notNull(),
  description: text("description"),
  status: varchar("status", { length: 20 }).default("recruiting"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const bookings = pgTable(
  "bookings",
  {
    id: varchar("id", { length: 50 })
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    productId: varchar("product_id", { length: 50 })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    tripId: varchar("trip_id", { length: 50 }).references(() => trips.id, {
      onDelete: "set null",
    }),
    userId: varchar("user_id", { length: 50 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userName: varchar("user_name", { length: 100 }).notNull(),
    seats: integer("seats").notNull().default(1),
    totalPrice: integer("total_price").notNull(),
    status: varchar("status", { length: 20 }).default("confirmed"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => ({
    uniqueProductUser: unique().on(table.productId, table.userId),
  })
);

export const cachedDestinations = pgTable("cached_destinations", {
  id: varchar("id", { length: 100 }).primaryKey(),
  themeId: varchar("theme_id", { length: 50 }).notNull(),
  contentId: varchar("content_id", { length: 50 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  thumbnail: text("thumbnail"),
  description: text("description"),
  area: varchar("area", { length: 100 }),
  startDate: varchar("start_date", { length: 20 }),
  endDate: varchar("end_date", { length: 20 }),
  rawData: jsonb("raw_data"),
  cachedAt: timestamp("cached_at").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
});

export const cachedThemes = pgTable("cached_themes", {
  themeId: varchar("theme_id", { length: 50 }).primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  icon: varchar("icon", { length: 50 }).notNull(),
  color: varchar("color", { length: 20 }).notNull(),
  totalCount: integer("total_count").default(0),
  cachedAt: timestamp("cached_at").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
});

export const cachedCourseDetails = pgTable("cached_course_details", {
  id: varchar("id", { length: 100 }).primaryKey(),
  contentId: varchar("content_id", { length: 50 }).notNull(),
  subnum: integer("subnum").notNull(),
  subcontentId: varchar("subcontent_id", { length: 50 }),
  subname: varchar("subname", { length: 200 }).notNull(),
  subdetailoverview: text("subdetailoverview"),
  subdetailimg: text("subdetailimg"),
  cachedAt: timestamp("cached_at").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
});

export const tripStops = pgTable("trip_stops", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  tripId: varchar("trip_id", { length: 50 })
    .notNull()
    .references(() => trips.id, { onDelete: "cascade" }),
  stopOrder: integer("stop_order").notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description"),
  thumbnail: text("thumbnail"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tripAssignmentLogs = pgTable("trip_assignment_logs", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  productId: varchar("product_id", { length: 50 })
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  actorUserId: varchar("actor_user_id", { length: 50 }).references(() => users.id, {
    onDelete: "set null",
  }),
  actorName: varchar("actor_name", { length: 100 }),
  targetDriverId: varchar("target_driver_id", { length: 50 }).references(() => users.id, {
    onDelete: "set null",
  }),
  targetDriverName: varchar("target_driver_name", { length: 100 }),
  action: varchar("action", { length: 30 }).notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const settlements = pgTable("settlements", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  driverId: varchar("driver_id", { length: 50 })
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  driverName: varchar("driver_name", { length: 100 }).notNull(),
  periodStart: varchar("period_start", { length: 100 }).notNull(),
  periodEnd: varchar("period_end", { length: 100 }).notNull(),
  grossAmount: integer("gross_amount").notNull().default(0),
  platformFeeRate: integer("platform_fee_rate").notNull().default(10),
  platformFeeAmount: integer("platform_fee_amount").notNull().default(0),
  netAmount: integer("net_amount").notNull().default(0),
  tripCount: integer("trip_count").notNull().default(0),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const settlementItems = pgTable("settlement_items", {
  id: varchar("id", { length: 50 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  settlementId: varchar("settlement_id", { length: 50 })
    .notNull()
    .references(() => settlements.id, { onDelete: "cascade" }),
  tripId: varchar("trip_id", { length: 50 })
    .notNull()
    .references(() => trips.id, { onDelete: "cascade" }),
  tripDate: varchar("trip_date", { length: 100 }).notNull(),
  routeSummary: varchar("route_summary", { length: 200 }).notNull(),
  passengers: integer("passengers").notNull().default(0),
  grossAmount: integer("gross_amount").notNull().default(0),
  feeAmount: integer("fee_amount").notNull().default(0),
  netAmount: integer("net_amount").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  name: true,
  phone: true,
  isDriver: true,
  role: true,
});

export const insertProductSchema = createInsertSchema(products, {
  departureDate: z.union([z.string(), z.date().transform((d) => d.toISOString())]),
  bookingDeadline: z.union([z.string(), z.date().transform((d) => d.toISOString())]).optional(),
}).omit({
  id: true,
  currentPassengers: true,
  assignedDriverId: true,
  assignedDriverName: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProductStopSchema = createInsertSchema(productStops).omit({
  id: true,
  createdAt: true,
});

export const insertTripSchema = createInsertSchema(trips, {
  departureDate: z.union([z.string(), z.date().transform((d) => d.toISOString())]),
}).omit({
  id: true,
  createdAt: true,
  currentPassengers: true,
  status: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  status: true,
  tripId: true,
});

export const insertTripStopSchema = createInsertSchema(tripStops).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

export type InsertProductStop = z.infer<typeof insertProductStopSchema>;
export type ProductStop = typeof productStops.$inferSelect;

export type InsertTrip = z.infer<typeof insertTripSchema>;
export type Trip = typeof trips.$inferSelect;

export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookings.$inferSelect;

export type CachedDestination = typeof cachedDestinations.$inferSelect;
export type CachedTheme = typeof cachedThemes.$inferSelect;
export type CachedCourseDetail = typeof cachedCourseDetails.$inferSelect;

export type TripStop = typeof tripStops.$inferSelect;
export type InsertTripStop = z.infer<typeof insertTripStopSchema>;

export type TripAssignmentLog = typeof tripAssignmentLogs.$inferSelect;
export type Settlement = typeof settlements.$inferSelect;
export type SettlementItem = typeof settlementItems.$inferSelect;