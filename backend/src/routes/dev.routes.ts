import { Router } from "express";
import prisma from "../config/prisma";

const router = Router();

router.post("/setup", async (_req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(403).json({
      success: false,
      message: "Not available in production"
    });
  }

  try {
    const user = await prisma.user.upsert({
      where: { email: "demo@reachinbox.com" },
      update: {},
      create: {
        name: "Demo User",
        email: "demo@reachinbox.com"
      }
    });

    const sender = await prisma.emailSender.upsert({
      where: {
        email_userId: {
          email: "sender@reachinbox.com",
          userId: user.id
        }
      },
      update: {},
      create: {
        email: "sender@reachinbox.com",
        name: "Demo Sender",
        hourlyLimit: 100,
        userId: user.id
      }
    });

    res.json({
      success: true,
      user,
      sender
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Setup failed"
    });
  }
});

export default router;