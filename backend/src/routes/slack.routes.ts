import { Router, Request, Response } from "express";
import { randomBytes } from "crypto";
import prisma from "../config/prisma";
import redis from "../config/redis";

const router = Router();

router.get("/connect", async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;

    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    const clientId = process.env.SLACK_CLIENT_ID;
    const redirectUri = process.env.SLACK_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      return res.status(500).json({
        message: "Slack OAuth environment variables are missing",
      });
    }

    const state = randomBytes(24).toString("hex");

    await redis.set(`slack:oauth:${state}`, userId, "EX", 600);

    const slackUrl = new URL("https://slack.com/oauth/v2/authorize");

    slackUrl.searchParams.set("client_id", clientId);
    slackUrl.searchParams.set("scope", "chat:write,im:write");
    slackUrl.searchParams.set("redirect_uri", redirectUri);
    slackUrl.searchParams.set("state", state);

    return res.redirect(slackUrl.toString());
  } catch (error) {
    console.error("Slack connect error:", error);
    return res.status(500).json({ message: "Unable to start Slack OAuth" });
  }
});

router.get("/callback", async (req: Request, res: Response) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.status(400).send(`Slack authorization failed: ${error}`);
    }

    if (typeof code !== "string" || typeof state !== "string") {
      return res.status(400).send("Missing OAuth code or state");
    }

    const stateKey = `slack:oauth:${state}`;
    const userId = await redis.get(stateKey);

    if (!userId) {
      return res.status(400).send("Invalid or expired OAuth state");
    }

    await redis.del(stateKey);

    const clientId = process.env.SLACK_CLIENT_ID;
    const clientSecret = process.env.SLACK_CLIENT_SECRET;
    const redirectUri = process.env.SLACK_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      return res.status(500).send("Slack OAuth configuration is incomplete");
    }

    const tokenResponse = await fetch("https://slack.com/api/oauth.v2.access", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenData.ok || !tokenData.access_token) {
      console.error("Slack token exchange failed:", tokenData);
      return res.status(400).send("Unable to complete Slack authorization");
    }

    const botToken = tokenData.access_token;
    const slackUserId = tokenData.authed_user?.id;

    if (!slackUserId) {
      return res.status(400).send("Slack user ID was not returned");
    }

    // Open a direct message conversation with the installing user.
    const dmResponse = await fetch(
      "https://slack.com/api/conversations.open",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${botToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          users: slackUserId,
        }),
      }
    );

    const dmData = await dmResponse.json();

    if (!dmData.ok || !dmData.channel?.id) {
      console.error("Slack DM creation failed:", dmData);
      return res.status(400).send(
        "Slack connected, but unable to open a notification DM. Check im:write permission."
      );
    }

    await prisma.slackConnection.upsert({
      where: { userId },
      update: {
        teamId: tokenData.team?.id,
        teamName: tokenData.team?.name,
        accessToken: botToken,
        channelId: dmData.channel.id,
      },
      create: {
        userId,
        teamId: tokenData.team?.id,
        teamName: tokenData.team?.name,
        accessToken: botToken,
        channelId: dmData.channel.id,
      },
    });

    return res.send(
      "Slack connected successfully! You can close this page and return to ReachInbox."
    );
  } catch (error) {
    console.error("Slack callback error:", error);
    return res.status(500).send("Slack connection failed");
  }
});

export default router;