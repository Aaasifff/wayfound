import Anthropic from "@anthropic-ai/sdk";
import express from "express";
import { fileURLToPath } from "node:url";
import { GuideError, TIERS, writeGuide } from "./guide.js";
import { SAMPLE_GUIDE } from "./sample.js";

const MAX_DESTINATION = 100;

// Turns an API failure into a status and a message that is safe to show.
function explain(error) {
  if (error instanceof GuideError) return [422, error.message];
  if (
    error instanceof Anthropic.CredentialsError ||
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  ) {
    return [503, "The server's Claude API key is missing or was not accepted."];
  }
  if (error instanceof Anthropic.RateLimitError) {
    return [503, "The guide is busy. Try again in a minute."];
  }
  return [502, "Couldn't reach the guide. Try again in a moment."];
}

export function createApp({ client, demo = false }) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "2kb" }));

  app.post("/api/guide", async (request, response) => {
    const { destination, tripStyle } = request.body ?? {};
    const place = typeof destination === "string" ? destination.trim() : "";
    if (!place || place.length > MAX_DESTINATION || !TIERS.includes(tripStyle)) {
      response.status(400).json({ error: "Enter a place (up to 100 characters) and a trip style." });
      return;
    }
    if (demo) {
      response.json({ guide: SAMPLE_GUIDE, demo: true });
      return;
    }
    try {
      response.json({ guide: await writeGuide(client, place, tripStyle), demo: false });
    } catch (error) {
      const [status, message] = explain(error);
      if (!(error instanceof GuideError)) console.error(error);
      response.status(status).json({ error: message });
    }
  });

  app.use(express.static(fileURLToPath(new URL("../dist", import.meta.url))));

  // Unreadable or oversized requests. Express finds this handler by its four arguments.
  app.use((error, _request, response, _next) => {
    response.status(error.status ?? 500).json({ error: "The request could not be read." });
  });
  return app;
}
