
import { Worker, DelayedError } from "bullmq";
import redis from "../config/redis";
import prisma from "../config/prisma";
import transporter from "../config/mailer";
import nodemailer from "nodemailer";
import { reserveEmailSlot } from "../services/rateLimiter";
import { notifySlackRateLimit } from "../services/slackNotifier";
import { indexEmail } from "../services/emailSearch.services";

interface EmailJobData {
	scheduledEmailId: string;
}

export const emailWorker = new Worker<EmailJobData>(
	"email-queue",
	async (job, token) => {
		const { scheduledEmailId } = job.data;

		const email = await prisma.scheduledEmail.findUnique({
			where: { id: scheduledEmailId },
			include: {
				sender: true,
				campaign: true,
			},
		});

		if (!email) {
			throw new Error("Scheduled email not found");
		}

		if (email.status === "SENT" || email.status === "CANCELLED") {
			return { skipped: true };
		}

		// Reserve an hourly slot and enforce minimum delay.
		const reservation = await reserveEmailSlot(
			email.senderId,
			email.campaignId,
			Number(process.env.GLOBAL_HOURLY_LIMIT) || 1000,
			email.sender.hourlyLimit,
			email.campaign.hourlyLimit ?? 0,
			email.campaign.delaySeconds
		);
		if (!reservation.allowed) {
			try {
				await notifySlackRateLimit(
					email.userId,
					reservation.reason,
					email.campaign.name
				);
			} catch (error) {
				console.error("Slack notification failed:", error);
			}

			const retryAt = Date.now() + reservation.retryAfterMs;

			console.log(
				`Email delayed: ${email.recipientEmail}. Reason: ${reservation.reason}`
			);

			await prisma.scheduledEmail.update({
				where: { id: scheduledEmailId },
				data: {
					status: "SCHEDULED",
					scheduledAt: new Date(retryAt)
				}
			});

			await job.moveToDelayed(retryAt, token);
			throw new DelayedError();
		}
		await prisma.scheduledEmail.update({
			where: { id: scheduledEmailId },
			data: {
				status: "PROCESSING",
				attempts: { increment: 1 },
				lastError: null,
			},
		});

		try {
			await indexEmail({
				id: email.id,
				userId: email.userId,
				campaignId: email.campaignId,
				senderId: email.senderId,
				recipientEmail: email.recipientEmail,
				subject: email.subject,
				body: email.body,
				status: "SENT",
				scheduledAt: email.scheduledAt,
				sentAt: new Date(),
			});

			console.log("Email indexed in Elasticsearch:", email.id);
		} catch (error) {
			console.error("Email indexing failed:", error);
		}

		try {
			const info = await transporter.sendMail({
				from: process.env.SMTP_FROM,
				to: email.recipientEmail,
				subject: email.subject,
				text: email.body,
			});

			await prisma.scheduledEmail.update({
				where: { id: scheduledEmailId },
				data: {
					status: "SENT",
					sentAt: new Date(),
					lastError: null,
				},
			});

			console.log("Email sent:", email.recipientEmail);
			console.log("Preview URL:", nodemailer.getTestMessageUrl(info));

			return { success: true };
		} catch (error) {
			await prisma.scheduledEmail.update({
				where: { id: scheduledEmailId },
				data: {
					lastError:
						error instanceof Error ? error.message : "Unknown error",
				},
			});

			throw error;
		}
	},
	{
		connection: redis,
		concurrency: Number(process.env.WORKER_CONCURRENCY) || 5,
	}
);

emailWorker.on("completed", (job) => {
	console.log(`Email job ${job.id} completed`);
});

emailWorker.on("failed", async (job, error) => {
	console.error(`Email job ${job?.id} failed:`, error.message);

	if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
		await prisma.scheduledEmail.update({
			where: { id: job.data.scheduledEmailId },
			data: {
				status: "FAILED",
				lastError: error.message,
			},
		});
	}
});
