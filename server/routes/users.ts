import { Router } from "express";
import { storage } from "../storage";
import { insertUserSchema } from "@shared/schema";

const router = Router();

router.get("/drivers", async (_req, res) => {
  try {
    const drivers = await storage.getDriverUsers();
    res.json({ success: true, data: drivers });
  } catch (error) {
    console.error("Failed to get drivers:", error);
    res.status(500).json({ success: false, error: "Failed to get drivers" });
  }
});

router.get("/username/:username", async (req, res) => {
  try {
    const user = await storage.getUserByUsername(req.params.username);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("Failed to get user by username:", error);
    res.status(500).json({ success: false, error: "Failed to get user" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const user = await storage.getUser(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("Failed to get user:", error);
    res.status(500).json({ success: false, error: "Failed to get user" });
  }
});

router.post("/", async (req, res) => {
  try {
    const parsed = insertUserSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid user data",
        details: parsed.error.issues,
      });
    }

    const existing = await storage.getUserByUsername(parsed.data.username);
    if (existing) {
      const updated = await storage.updateUserRole(
        existing.id,
        parsed.data.role ?? existing.role ?? "traveler",
        parsed.data.isDriver ?? existing.isDriver ?? false
      );
      return res.json({ success: true, data: updated ?? existing });
    }

    const user = await storage.createUser(parsed.data);
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    console.error("Failed to create user:", error);
    res.status(500).json({ success: false, error: "Failed to create user" });
  }
});

router.patch("/:id/driver-status", async (req, res) => {
  try {
    const { isDriver } = req.body;
    const user = await storage.updateUserDriverStatus(req.params.id, !!isDriver);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("Failed to update driver status:", error);
    res.status(500).json({ success: false, error: "Failed to update driver status" });
  }
});

router.patch("/:id/role", async (req, res) => {
  try {
    const { role, isDriver } = req.body;
    const user = await storage.updateUserRole(req.params.id, role, !!isDriver);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("Failed to update role:", error);
    res.status(500).json({ success: false, error: "Failed to update role" });
  }
});

export default router;