import { Router } from "express";
import { storage } from "../storage";
import { insertUserSchema } from "@shared/schema";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const parsed = insertUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid user data",
        details: parsed.error.issues 
      });
    }

    const VALID_ROLES = ["traveler", "driver", "creator"];
    const incomingRole = parsed.data.role as string | undefined;
    if (incomingRole && !VALID_ROLES.includes(incomingRole)) {
      return res.status(400).json({ success: false, error: "Invalid role. Must be traveler, driver, or creator" });
    }

    const existingUser = await storage.getUserByUsername(parsed.data.username);
    if (existingUser) {
      if (incomingRole && incomingRole !== existingUser.role) {
        const isDriver = incomingRole === "driver";
        const updated = await storage.updateUserRole(existingUser.id, incomingRole, isDriver);
        return res.json({ success: true, data: updated ?? existingUser });
      }
      return res.json({ success: true, data: existingUser });
    }

    const user = await storage.createUser(parsed.data);
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    console.error("Failed to create user:", error);
    res.status(500).json({ success: false, error: "Failed to create user" });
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

router.get("/username/:username", async (req, res) => {
  try {
    const user = await storage.getUserByUsername(req.params.username);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("Failed to get user:", error);
    res.status(500).json({ success: false, error: "Failed to get user" });
  }
});

router.patch("/:id/driver", async (req, res) => {
  try {
    const { isDriver } = req.body;
    if (typeof isDriver !== "boolean") {
      return res.status(400).json({ success: false, error: "isDriver must be a boolean" });
    }

    const user = await storage.updateUserDriverStatus(req.params.id, isDriver);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    console.error("Failed to update user:", error);
    res.status(500).json({ success: false, error: "Failed to update user" });
  }
});

export default router;
