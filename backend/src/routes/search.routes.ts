
import { Router, Request, Response } from "express";
import elasticClient from "../config/elasticsearch";
import { AuthRequest } from "../middleware/auth.middleware";
import { EmailStatus } from "@prisma/client";

const router = Router();

router.get("/emails", async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).user!.userId;

    const q = (req.query.q as string)?.trim();
    const status = req.query.status as string | undefined;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Search query q is required",
      });
    }

    const allowedStatuses = Object.values(EmailStatus);

    if (status && !allowedStatuses.includes(status as EmailStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email status",
      });
    }

    const filters: any[] = [
      { term: { "userId.keyword": userId } },
    ];

    if (status) {
      filters.push({
        term: { "status.keyword": status },
      });
    }

    const result = await elasticClient.search({
      index: "emails",
      from: (page - 1) * limit,
      size: limit,
      query: {
        bool: {
          must: [
            {
              multi_match: {
                query: q,
                fields: [
                  "subject^3",
                  "recipientEmail^2",
                  "body",
                ],
                fuzziness: "AUTO",
              },
            },
          ],
          filter: filters,
        },
      },
    });

    const emails = result.hits.hits.map((hit) => ({
      id: hit._id,
      ...(hit._source ?? {}),
    }));

    const total =
      typeof result.hits.total === "number"
        ? result.hits.total
        : result.hits.total?.value ?? 0;

    return res.json({
      success: true,
      data: emails,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Email search error:", error);

    return res.status(500).json({
      success: false,
      message: "Email search failed",
    });
  }
});

export default router;
