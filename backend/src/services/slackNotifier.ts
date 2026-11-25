import prisma from "../config/prisma";
import redis from "../config/redis";

export async function notifySlackRateLimit(
  userId: string,
  reason: string,
  campaignName: string
) {
  const connection = await prisma.slackConnection.findUnique({
    where: { userId },
  });

  if (!connection?.accessToken || !connection.channelId) {
    console.log("Slack notification skipped: user has not connected Slack");
    return;
  }

  // Avoid sending repeated alerts for the same reason in one hour.
  const hour = Math.floor(Date.now() / 3600000);
  const notificationKey = `slack:alert:${userId}:${reason}:${hour}`;

  const reserved = await redis.set(
    notificationKey,
    "1",
    "EX",
    3600,
    "NX"
  );

  if (reserved !== "OK") {
    return;
  }

  const readableReason: Record<string, string> = {
    global_hourly_limit: "Global hourly email limit",
    sender_hourly_limit: "Sender hourly email limit",
    campaign_hourly_limit: "Campaign hourly email limit",
    minimum_delay: "Minimum sending delay",
  };

  try {
    const response = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${connection.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        channel: connection.channelId,
        text:
          `⚠️ *ReachInbox Rate Limit Alert*\n` +
          `Campaign: ${campaignName}\n` +
          `Reason: ${readableReason[reason] || reason}\n` +
          `Emails have been rescheduled instead of dropped.`,
      }),
    });

    const result = await response.json();

    if (!result.ok) {
      throw new Error(result.error || "Slack message failed");
    }

    console.log("Slack rate-limit notification sent");
  } catch (error) {
    // Don't let a Slack failure interrupt email scheduling.
    await redis.del(notificationKey);
    console.error("Slack notification error:", error);
  }
}