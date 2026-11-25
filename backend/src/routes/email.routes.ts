import { Router } from "express";
import prisma from "../config/prisma";
import { EmailStatus } from "@prisma/client";
import { AuthRequest } from "../middleware/auth.middleware";

const router = Router();

router.get("/", async (req, res) => {
  try {
 const userId = (req as AuthRequest).user!.userId;
    const status = req.query.status as string;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const allowedStatuses = Object.values(EmailStatus);

   if (status && !allowedStatuses.includes(status as EmailStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email status"
      });
    }

    const where = {
      userId,
      ...(status ? { status: status as EmailStatus } : {})
    };

    const [emails, total] = await Promise.all([
      prisma.scheduledEmail.findMany({
        where,
        include: {
          campaign: {
            select: {
              name: true
            }
          },
          sender: {
            select: {
              email: true
            }
          }
        },
        orderBy: {
          scheduledAt: "desc"
        },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.scheduledEmail.count({ where })
    ]);

    return res.status(200).json({
      success: true,
      data: emails,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Fetch emails error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch emails"
    });
  }
});

export default router;