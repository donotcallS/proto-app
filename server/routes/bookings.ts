import { Router } from "express";
import { storage } from "../storage";
import { insertBookingSchema } from "@shared/schema";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const bookings = await storage.getAllBookings();
    res.json({ success: true, data: bookings });
  } catch (error) {
    console.error("Failed to get bookings:", error);
    res.status(500).json({ success: false, error: "Failed to get bookings" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const booking = await storage.getBookingById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    res.json({ success: true, data: booking });
  } catch (error) {
    console.error("Failed to get booking:", error);
    res.status(500).json({ success: false, error: "Failed to get booking" });
  }
});

router.get("/user/:userId", async (req, res) => {
  try {
    const bookings = await storage.getBookingsByUser(req.params.userId);
    res.json({ success: true, data: bookings });
  } catch (error) {
    console.error("Failed to get user bookings:", error);
    res.status(500).json({ success: false, error: "Failed to get user bookings" });
  }
});

router.get("/trip/:tripId", async (req, res) => {
  try {
    const bookings = await storage.getBookingsByTrip(req.params.tripId);
    res.json({ success: true, data: bookings });
  } catch (error) {
    console.error("Failed to get trip bookings:", error);
    res.status(500).json({ success: false, error: "Failed to get trip bookings" });
  }
});

router.post("/", async (req, res) => {
  try {
    const parsed = insertBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid booking data",
        details: parsed.error.issues 
      });
    }

    const trip = await storage.getTripById(parsed.data.tripId);
    if (!trip) {
      return res.status(404).json({ success: false, error: "Trip not found" });
    }

    const seatsAvailable = trip.maxPassengers - (trip.currentPassengers || 0);
    if (parsed.data.seats > seatsAvailable) {
      return res.status(400).json({ success: false, error: "Not enough seats available" });
    }

    const booking = await storage.createBooking(parsed.data);
    res.status(201).json({ success: true, data: booking });
  } catch (error) {
    console.error("Failed to create booking:", error);
    res.status(500).json({ success: false, error: "Failed to create booking" });
  }
});

router.patch("/:id/cancel", async (req, res) => {
  try {
    const booking = await storage.cancelBooking(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    res.json({ success: true, data: booking });
  } catch (error) {
    console.error("Failed to cancel booking:", error);
    res.status(500).json({ success: false, error: "Failed to cancel booking" });
  }
});

export default router;
