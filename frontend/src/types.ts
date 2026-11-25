
export type Sender = {
  id: string;
  email: string;
  name: string | null;
  hourlyLimit: number;
};

export type User = {
  name: string;
  email: string;
  avatar?: string;
};

export type Email = {
  id: string;
  recipientEmail: string;
  subject: string;
  status: string;
  scheduledAt: string;
  sentAt?: string | null;
};
