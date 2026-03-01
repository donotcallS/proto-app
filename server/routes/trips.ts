import { Router } from "express";
import { storage } from "../storage";
import { insertTripSchema } from "@shared/schema";
import { getCourseSubDetails } from "../services/tourApiService";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const trips = await storage.getAllTrips();
    res.json({ success: true, data: trips });
  } catch (error) {
    console.error("Failed to get trips:", error);
    res.status(500).json({ success: false, error: "Failed to get trips" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const trip = await storage.getTripById(req.params.id);
    if (!trip) {
      return res.status(404).json({ success: false, error: "Trip not found" });
    }

    let subCourses: any[] = [];
    if (trip.destinationContentId) {
      try {
        subCourses = await getCourseSubDetails(trip.destinationContentId);
      } catch (err) {
        console.error("세부 코스 조회 실패:", err);
      }
    }

    res.json({ success: true, data: { ...trip, subCourses } });
  } catch (error) {
    console.error("Failed to get trip:", error);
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

router.post("/", async (req, res) => {
  try {
    const parsed = insertTripSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid trip data",
        details: parsed.error.issues 
      });
    }

    const trip = await storage.createTrip(parsed.data);
    res.status(201).json({ success: true, data: trip });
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
