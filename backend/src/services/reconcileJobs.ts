import prisma from "../config/prisma";
import { emailQueue } from "../queues/email.queues";

export async function reconcileJobs() {
  console.log("Starting job reconciliation...");

  const emails = await prisma.scheduledEmail.findMany({
    where: {
      status: "SCHEDULED",
    },
  });

  let restored = 0;

  for (const email of emails) {
    const jobId = `email-${email.id}`;

    // Check whether job already exists in BullMQ
    const existingJob = await emailQueue.getJob(jobId);

    if (existingJob) {
      continue;
    }

    // Restore missing job
    await emailQueue.add(
      "send-email",
      { scheduledEmailId: email.id },
      {
        jobId,
        delay: Math.max(
          0,
          email.scheduledAt.getTime() - Date.now()
        ),
      }
    );

    await prisma.scheduledEmail.update({
      where: { id: email.id },
      data: { bullJobId: jobId },
    });

    restored++;
  }

  console.log(`Job reconciliation completed. Restored: ${restored}`);
}