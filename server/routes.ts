import type { Express } from "express";
import { createServer, type Server } from "node:http";
import destinationsRouter from "./routes/destinations";

export async function registerRoutes(app: Express): Promise<Server> {
  app.use("/api/destinations", destinationsRouter);

  const httpServer = createServer(app);

  return httpServer;
}
