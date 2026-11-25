
import { Router } from "express";
import prisma from "../config/prisma";
import { AuthRequest } from "../middleware/auth.middleware";

const router = Router();


router.get("/", async (req, res) => {
  try {
    const userId = (req as AuthRequest).user!.userId;

    const senders = await prisma.emailSender.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ success: true, senders });
  } catch (error) {
    console.error("Fetch senders error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch senders",
    });
  }
});



router.post("/", async (req, res) => {
  try {
    const userId = (req as AuthRequest).user!.userId;

    const { email, name, hourlyLimit = 100 } = req.body;

    if (
      !email ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !Number.isInteger(hourlyLimit) ||
      hourlyLimit < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid sender details",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingSender = await prisma.emailSender.findFirst({
      where: {
        email: normalizedEmail,
        userId,
      },
    });

    if (existingSender) {
      return res.status(409).json({
        success: false,
        message: "Sender already exists",
      });
    }

    const sender = await prisma.emailSender.create({
      data: {
        email: normalizedEmail,
        name: name?.trim() || null,
        hourlyLimit,
        userId,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Sender created successfully",
      sender,
    });
  } catch (error) {
    console.error("Sender creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create sender",
    });
  }
});

export default router;
