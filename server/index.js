import Anthropic from "@anthropic-ai/sdk";
import { createApp } from "./app.js";

const demo = process.env.WAYFOUND_DEMO === "1";
const port = Number(process.env.PORT) || 3000;

// Local only: anyone who can reach this server can spend the API key's credit.
createApp({ client: demo ? null : new Anthropic(), demo }).listen(port, "127.0.0.1", (error) => {
  if (error) throw error;
  console.log(`Wayfound is at http://localhost:${port}${demo ? " (demo: one fixed sample guide)" : ""}`);
});
