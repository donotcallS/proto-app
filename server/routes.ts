import type { Express } from "express";
import { createServer, type Server } from "node:http";
import destinationsRouter from "./routes/destinations";
import usersRouter from "./routes/users";
import tripsRouter from "./routes/trips";
import productsRouter from "./routes/products";
import bookingsRouter from "./routes/bookings";
import settlementsRouter from "./routes/settlements";
import { seedTripsFromRecommended } from "./services/tripSeeder";

export async function registerRoutes(app: Express): Promise<Server> {
  app.use("/api/destinations", destinationsRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/products", productsRouter);
  app.use("/api/trips", tripsRouter);
  app.use("/api/bookings", bookingsRouter);
  app.use("/api/settlements", settlementsRouter);

  seedTripsFromRecommended().catch((err) =>
    console.error("운행 시드 실패:", err)
  );

  const httpServer = createServer(app);
  return httpServer;
}