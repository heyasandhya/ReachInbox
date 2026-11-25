import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.resolve(process.cwd(), "backend/.env"),
});


import prisma from "../config/prisma";
import { indexEmail } from "../services/emailSearch.services";


async function backfillEmails() {
  let lastId: string | undefined;
  let totalIndexed = 0;

  try {
    while (true) {
      const emails = await prisma.scheduledEmail.findMany({
        where: {
          status: {
            in: ["SCHEDULED", "SENT"],
          },
        },
        take: 100,
        orderBy: {
          id: "asc",
        },
        ...(lastId ? { cursor: { id: lastId }, skip: 1 } : {}),
      });

      if (emails.length === 0) break;

      for (const email of emails) {
        await indexEmail({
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
        });

        totalIndexed++;
      }

      lastId = emails[emails.length - 1].id;

      console.log(`Indexed ${totalIndexed} emails...`);
    }

    console.log(`Backfill completed. Total indexed: ${totalIndexed}`);
  } catch (error) {
    console.error("Backfill failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

backfillEmails();
