import { Router } from "express";
import { insertTripSchema } from "@shared/schema";
import { storage } from "../storage";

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

router.get("/drivers/available", async (_req, res) => {
  try {
    const drivers = await storage.getAvailableDrivers();
    res.json({ success: true, data: drivers });
  } catch (error) {
    console.error("Failed to get drivers:", error);
    res.status(500).json({ success: false, error: "Failed to get drivers" });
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

router.get("/creator/:creatorId", async (req, res) => {
  try {
    const trips = await storage.getTripsByCreator(req.params.creatorId);
    res.json({ success: true, data: trips });
  } catch (error) {
    console.error("Failed to get creator trips:", error);
    res.status(500).json({ success: false, error: "Failed to get creator trips" });
  }
});

router.get("/content/:contentId", async (req, res) => {
  try {
    const trip = await storage.getTripByContentId(req.params.contentId);
    if (!trip) {
      return res.status(404).json({ success: false, error: "Trip not found" });
    }
    res.json({ success: true, data: trip });
  } catch (error) {
    console.error("Failed to get trip:", error);
    res.status(500).json({ success: false, error: "Failed to get trip" });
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

    if (!parsed.data.creatorId || !parsed.data.creatorName) {
      return res.status(400).json({
        success: false,
        error: "creatorId and creatorName are required",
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
    const validStatuses = [
      "recruiting",
      "confirmed_pending_driver",
      "confirmed",
      "completed",
      "cancelled",
    ];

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

router.patch("/:id/assign-driver", async (req, res) => {
  try {
    const { driverId } = req.body;

    if (!driverId) {
      return res.status(400).json({ success: false, error: "driverId is required" });
    }

    const existingTrip = await storage.getTripById(req.params.id);
    if (!existingTrip) {
      return res.status(404).json({ success: false, error: "Trip not found" });
    }

    if (existingTrip.status !== "confirmed_pending_driver") {
      return res.status(400).json({
        success: false,
        error: "Only confirmed_pending_driver trips can assign a driver",
      });
    }

    const trip = await storage.assignDriver(req.params.id, driverId);
    if (!trip) {
      return res.status(404).json({ success: false, error: "Driver not found" });
    }

    res.json({ success: true, data: trip });
  } catch (error) {
    console.error("Failed to assign driver:", error);
    res.status(500).json({ success: false, error: "Failed to assign driver" });
  }
});

export default router;