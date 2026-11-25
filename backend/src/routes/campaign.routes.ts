import { Router } from "express";
import prisma from "../config/prisma";
import { emailQueue } from "../queues/email.queues";
import { AuthRequest } from "../middleware/auth.middleware";
import { indexEmail } from "../services/emailSearch.services";


const router = Router();

router.post("/", async (req, res) => {
  try {
    const {
      senderId,
      name,
      subject,
      body,
      recipients,
      startTime,
      delaySeconds = 0,
      hourlyLimit
    } = req.body;

    const userId = (req as AuthRequest).user!.userId;

    if (
      !senderId ||
      !name ||
      !subject ||
      !body ||
      !Array.isArray(recipients) ||
      recipients.length === 0 ||
      !startTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields"
      });
    }

    if (
      !Number.isInteger(delaySeconds) ||
      delaySeconds < 0 ||
      (hourlyLimit !== undefined &&
        (!Number.isInteger(hourlyLimit) || hourlyLimit < 1))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid delay or hourly limit"
      });
    }

    const normalizedRecipients = [
      ...new Set(
        recipients
          .filter((email: unknown): email is string =>
            typeof email === "string"
          )
          .map((email: string) => email.trim().toLowerCase())
          .filter((email: string) =>
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          )
      )
    ];

    if (normalizedRecipients.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid recipient emails found"
      });
    }

    const [user, sender] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.emailSender.findFirst({
        where: { id: senderId, userId }
      })
    ]);

    if (!user || !sender) {
      return res.status(404).json({
        success: false,
        message: "User or sender not found"
      });
    }

    const requestedStart = new Date(startTime);

    if (Number.isNaN(requestedStart.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid start time"
      });
    }

    const baseTime = new Date(
      Math.max(requestedStart.getTime(), Date.now())
    );

    const campaign = await prisma.emailCampaign.create({
      data: {
        name,
        subject,
        body,
        status: "SCHEDULED",
        startTime: baseTime,
        delaySeconds,
        hourlyLimit: hourlyLimit ?? null,
        userId
      }
    });

    const emails = await prisma.scheduledEmail.createManyAndReturn({
      data: normalizedRecipients.map((recipientEmail, index) => ({
        recipientEmail,
        subject,
        body,
        status: "SCHEDULED",
        scheduledAt: new Date(
          baseTime.getTime() + index * delaySeconds * 1000
        ),
        idempotencyKey:
          `${campaign.id}-${recipientEmail}`,
        userId,
        campaignId: campaign.id,
        senderId
      }))
    });

    await Promise.all(
      emails.map(async (email) => {
        const jobId = `email-${email.id}`;

        await emailQueue.add(
          "send-email",
          { scheduledEmailId: email.id },
          {
            jobId,
            delay: Math.max(
              0,
              email.scheduledAt.getTime() - Date.now()
            )
          }
        );

        await prisma.scheduledEmail.update({
          where: { id: email.id },
          data: { bullJobId: jobId }
        });
      })
    );


    // Index scheduled emails for Elasticsearch search.
    // Search indexing failure should not interrupt campaign scheduling.
    const indexingResults = await Promise.allSettled(
      emails.map((email) =>
        indexEmail({
          id: email.id,
          userId: email.userId,
          campaignId: email.campaignId,
          senderId: email.senderId,
          recipientEmail: email.recipientEmail,
          subject: email.subject,
          body: email.body,
          status: email.status,
          scheduledAt: email.scheduledAt,
          sentAt: email.sentAt,
        })
      )
    );

    const failedIndexCount = indexingResults.filter(
      (result) => result.status === "rejected"
    ).length;

    if (failedIndexCount > 0) {
      console.error(
        `Failed to index ${failedIndexCount} scheduled email(s) in Elasticsearch`
      );
    }


    return res.status(201).json({
      success: true,
      message: "Campaign scheduled successfully",
      campaignId: campaign.id,
      totalRecipients: emails.length,
      scheduledEmails: emails
    });
  } catch (error) {
    console.error("Campaign scheduling error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to schedule campaign"
    });
  }
});

export default router;