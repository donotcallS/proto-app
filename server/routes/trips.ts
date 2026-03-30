import { Router } from "express";
import { storage } from "../storage";
import { insertTripSchema } from "@shared/schema";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const trips = await storage.getAllTrips();
    res.json({ success: true, data: trips });
  } catch (error) {
    console.error("Failed to get trips:", error);
    res.status(500).json({ success: false, error: "Failed to get trips" });
  }
});

router.get("/by-content/:contentId", async (req, res) => {
  try {
    const trip = await storage.getTripByContentId(req.params.contentId);
    if (!trip) {
      return res.status(404).json({ success: false, error: "Trip not found" });
    }
    const stops = await storage.getStopsByTrip(trip.id);
    res.json({ success: true, data: { ...trip, stops } });
  } catch (error) {
    console.error("Failed to get trip by contentId:", error);
    res.status(500).json({ success: false, error: "Failed to get trip" });
  }
});

router.get("/driver/:driverId", async (req, res) => {
  try {
    const trips = await storage.getTripsByDriver(req.params.driverId);
    res.json({ success: true, data: trips });
  } catch (error) {
    console.error("Failed to get driver trips:", error);
    res.status(500).json({ success: false, error: "Failed to get driver trips" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const trip = await storage.getTripById(req.params.id);
    if (!trip) {
      return res.status(404).json({ success: false, error: "Trip not found" });
    }

    const stops = await storage.getStopsByTrip(trip.id);
    res.json({ success: true, data: { ...trip, stops } });
  } catch (error) {
    console.error("Failed to get trip:", error);
    res.status(500).json({ success: false, error: "Failed to get trip" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { stops: stopsInput, ...tripData } = req.body;
    const parsed = insertTripSchema.safeParse(tripData);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid trip data",
        details: parsed.error.issues,
      });
    }

    const trip = await storage.createTrip(parsed.data);

    let stops: any[] = [];
    if (Array.isArray(stopsInput) && stopsInput.length > 0) {
      stops = await storage.createTripStops(
        trip.id,
        stopsInput.map((s: any, i: number) => ({
          stopOrder: s.stopOrder ?? i + 1,
          name: s.name,
          description: s.description || undefined,
          thumbnail: s.thumbnail || undefined,
        }))
      );
    }

    res.status(201).json({ success: true, data: { ...trip, stops } });
  } catch (error) {
    console.error("Failed to create trip:", error);
    res.status(500).json({ success: false, error: "Failed to create trip" });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["recruiting", "confirmed", "completed", "cancelled"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: "Invalid status" });
    }

    const trip = await storage.updateTripStatus(req.params.id, status);
    if (!trip) {
      return res.status(404).json({ success: false, error: "Trip not found" });
    }

    res.json({ success: true, data: trip });
  } catch (error) {
    console.error("Failed to update trip status:", error);
    res.status(500).json({ success: false, error: "Failed to update trip status" });
  }
});

export default router;