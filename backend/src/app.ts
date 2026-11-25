
import express from "express";
import cors from "cors";
import prisma from "./config/prisma";
import redis from "./config/redis";
import transporter from "./config/mailer";
import devRoutes from "./routes/dev.routes";
import campaignRoutes from "./routes/campaign.routes";
import emailRoutes from "./routes/email.routes";
import slackRoutes from "./routes/slack.routes";
import queueRoutes from "./routes/queue.routes";
import elasticsearchRoutes from "./routes/elasticsearch.routes";
import searchRoutes from "./routes/search.routes";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes";
import { authenticate } from "./middleware/auth.middleware";
import senderRoutes from "./routes/sender.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
	res.status(200).json({
		success: true,
		message: "ReachInbox API is running"
	});
});

app.get("/api/db-check", async (_req, res) => {
	try {
		await prisma.$queryRaw`SELECT 1`;

		res.status(200).json({
			success: true,
			message: "Database connected successfully"
		});
	} catch (error) {
		console.error("Database connection error:", error);

		res.status(500).json({
			success: false,
			message: "Database connection failed"
		});
	}
});

app.get("/api/redis-check", async (_req, res) => {
	try {
		const result = await redis.ping();

		res.status(200).json({
			success: true,
			message: "Redis connected successfully",
			response: result
		});
	} catch (error) {
		console.error("Redis connection error:", error);

		res.status(500).json({
			success: false,
			message: "Redis connection failed"
		});
	}
});

app.get("/api/smtp-check", async (_req, res) => {
	try {
		await transporter.verify();

		res.status(200).json({
			success: true,
			message: "SMTP connection successful"
		});
	} catch (error) {
		console.error("SMTP error:", error);

		res.status(500).json({
			success: false,
			message: "SMTP connection failed"
		});
	}
});

app.use(cookieParser());

app.use("/api/auth", authRoutes);

// Development only
if (process.env.NODE_ENV !== "production") {
	app.use("/api/dev", devRoutes);
}

// Protected routes
app.use("/api/campaigns", authenticate, campaignRoutes);
app.use("/api/emails", authenticate, emailRoutes);
app.use("/api/search", authenticate, searchRoutes);
app.use("/api/senders", authenticate, senderRoutes);

// Other routes (temporarily unchanged)
app.use("/api/slack", slackRoutes);
app.use("/admin/queues", queueRoutes);
app.use("/api/elasticsearch", elasticsearchRoutes);
export default app;
