
import { Router } from "express";
import elasticClient from "../config/elasticsearch";

const router = Router();

router.get("/check", async (_req, res) => {
  try {
    const response = await elasticClient.ping();

    return res.json({
      success: true,
      message: "Elasticsearch connected successfully",
      response,
    });
  } catch (error) {
    console.error("Elasticsearch connection error:", error);

    return res.status(500).json({
      success: false,
      message: "Elasticsearch connection failed",
    });
  }
});

export default router;
