import { Router } from "express";
import { storage } from "../storage";
import { insertProductSchema } from "@shared/schema";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const products = await storage.getAllProducts();
    res.json({
      success: true,
      data: products.filter((p) => p.status !== "archived"),
    });
  } catch (error) {
    console.error("Failed to get products:", error);
    res.status(500).json({ success: false, error: "Failed to get products" });
  }
});

router.get("/creator/:creatorId", async (req, res) => {
  try {
    const products = await storage.getProductsByCreator(req.params.creatorId);
    res.json({ success: true, data: products });
  } catch (error) {
    console.error("Failed to get creator products:", error);
    res.status(500).json({ success: false, error: "Failed to get creator products" });
  }
});

router.get("/driver/:driverId", async (req, res) => {
  try {
    const products = await storage.getProductsByAssignedDriver(req.params.driverId);
    res.json({ success: true, data: products });
  } catch (error) {
    console.error("Failed to get driver products:", error);
    res.status(500).json({ success: false, error: "Failed to get driver products" });
  }
});

router.get("/:id/logs", async (req, res) => {
  try {
    const logs = await storage.getAssignmentLogsByProduct(req.params.id);
    res.json({ success: true, data: logs });
  } catch (error) {
    console.error("Failed to get assignment logs:", error);
    res.status(500).json({ success: false, error: "Failed to get assignment logs" });
  }
});

router.patch("/:id/assign-driver", async (req, res) => {
  try {
    const { driverId, actorUserId, actorName } = req.body;

    if (!driverId) {
      return res.status(400).json({ success: false, error: "driverId is required" });
    }

    const product = await storage.requestDriverAssignment(
      req.params.id,
      driverId,
      actorUserId,
      actorName
    );

    if (!product) {
      return res.status(400).json({
        success: false,
        error: "기사 배정 요청이 불가능한 상태이거나 기사 정보가 유효하지 않습니다.",
      });
    }

    res.json({ success: true, data: product });
  } catch (error) {
    console.error("Failed to request driver assignment:", error);
    res.status(500).json({ success: false, error: "Failed to request driver assignment" });
  }
});

router.patch("/:id/accept-assignment", async (req, res) => {
  try {
    const { driverId } = req.body;

    if (!driverId) {
      return res.status(400).json({ success: false, error: "driverId is required" });
    }

    const result = await storage.acceptDriverAssignment(req.params.id, driverId);
    if (!result) {
      return res.status(400).json({
        success: false,
        error: "기사 수락이 불가능한 상태입니다.",
      });
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error("Failed to accept driver assignment:", error);
    res.status(500).json({ success: false, error: "Failed to accept driver assignment" });
  }
});

router.patch("/:id/reject-assignment", async (req, res) => {
  try {
    const { driverId } = req.body;

    if (!driverId) {
      return res.status(400).json({ success: false, error: "driverId is required" });
    }

    const product = await storage.rejectDriverAssignment(req.params.id, driverId);
    if (!product) {
      return res.status(400).json({
        success: false,
        error: "기사 거절이 불가능한 상태입니다.",
      });
    }

    res.json({ success: true, data: product });
  } catch (error) {
    console.error("Failed to reject driver assignment:", error);
    res.status(500).json({ success: false, error: "Failed to reject driver assignment" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const product = await storage.getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, error: "Product not found" });
    }

    const stops = await storage.getStopsByProduct(product.id);
    res.json({ success: true, data: { ...product, stops } });
  } catch (error) {
    console.error("Failed to get product:", error);
    res.status(500).json({ success: false, error: "Failed to get product" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { stops: stopsInput, ...productData } = req.body;
    const parsed = insertProductSchema.safeParse(productData);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid product data",
        details: parsed.error.issues,
      });
    }

    const product = await storage.createProduct(parsed.data);

    let stops: any[] = [];
    if (Array.isArray(stopsInput) && stopsInput.length > 0) {
      stops = await storage.createProductStops(
        product.id,
        stopsInput.map((s: any, i: number) => ({
          stopOrder: s.stopOrder ?? i + 1,
          name: s.name,
          description: s.description || undefined,
          thumbnail: s.thumbnail || undefined,
          tourContentId: s.tourContentId || undefined,
        }))
      );
    }

    res.status(201).json({ success: true, data: { ...product, stops } });
  } catch (error) {
    console.error("Failed to create product:", error);
    res.status(500).json({ success: false, error: "Failed to create product" });
  }
});

export default router;