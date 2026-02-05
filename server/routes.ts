import type { Express } from "express";
import { createServer, type Server } from "node:http";
import destinationsRouter from "./routes/destinations";
import usersRouter from "./routes/users";
import tripsRouter from "./routes/trips";
import bookingsRouter from "./routes/bookings";

export async function registerRoutes(app: Express): Promise<Server> {
  app.use("/api/destinations", destinationsRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/trips", tripsRouter);
  app.use("/api/bookings", bookingsRouter);

  const httpServer = createServer(app);

  return httpServer;
}
