import { Router } from "express";
import { storage } from "../storage";

const router = Router();

router.get("/driver/:driverId", async (req, res) => {
  try {
    const settlements = await storage.getSettlementsByDriver(req.params.driverId);
    res.json({ success: true, data: settlements });
  } catch (error) {
    console.error("Failed to get driver settlements:", error);
    res.status(500).json({ success: false, error: "Failed to get driver settlements" });
  }
});

router.get("/:id/items", async (req, res) => {
  try {
    const items = await storage.getSettlementItems(req.params.id);
    res.json({ success: true, data: items });
  } catch (error) {
    console.error("Failed to get settlement items:", error);
    res.status(500).json({ success: false, error: "Failed to get settlement items" });
  }
});

router.post("/generate", async (req, res) => {
  try {
    const { driverId, periodStart, periodEnd, platformFeeRate } = req.body;

    if (!driverId || !periodStart || !periodEnd) {
      return res.status(400).json({
        success: false,
        error: "driverId, periodStart, periodEnd are required",
      });
    }

    const result = await storage.generateSettlementForDriver(
      driverId,
      periodStart,
      periodEnd,
      typeof platformFeeRate === "number" ? platformFeeRate : 10
    );

    if (!result) {
      return res.status(400).json({
        success: false,
        error: "정산 가능한 완료 운행이 없습니다.",
      });
    }

    res.status(201).json({ success: true, data: result });
  } catch (error) {
    console.error("Failed to generate settlement:", error);
    res.status(500).json({ success: false, error: "Failed to generate settlement" });
  }
});

router.patch("/:id/pay", async (req, res) => {
  try {
    const settlement = await storage.markSettlementPaid(req.params.id);
    if (!settlement) {
      return res.status(404).json({ success: false, error: "Settlement not found" });
    }
    res.json({ success: true, data: settlement });
  } catch (error) {
    console.error("Failed to mark settlement paid:", error);
    res.status(500).json({ success: false, error: "Failed to mark settlement paid" });
  }
});

export default router;