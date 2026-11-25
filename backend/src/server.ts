import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import { reconcileJobs } from "./services/reconcileJobs";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Restore pending jobs before starting worker
    await reconcileJobs();

    // Start worker after reconciliation
    await import("./workers/email.workers.js");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();