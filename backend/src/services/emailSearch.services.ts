
import elasticClient from "../config/elasticsearch";

interface EmailDocument {
  id: string;
  userId: string;
  campaignId: string;
  senderId: string;
  recipientEmail: string;
  subject: string;
  body: string;
  status: string;
  scheduledAt: Date;
  sentAt: Date | null;
}

export async function indexEmail(email: EmailDocument) {
  await elasticClient.index({
    index: "emails",
    id: email.id,
    document: {
      ...email,
      scheduledAt: email.scheduledAt.toISOString(),
      sentAt: email.sentAt?.toISOString() ?? null,
    },
    refresh: "wait_for",
  });
}
