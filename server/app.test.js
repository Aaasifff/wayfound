import Anthropic from "@anthropic-ai/sdk";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, mock, test } from "node:test";
import { createApp } from "./app.js";
import { SAMPLE_GUIDE } from "./sample.js";

mock.method(console, "error", () => {});

async function listen(handler) {
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  after(() => server.close());
  return `http://127.0.0.1:${server.address().port}`;
}

// The real SDK talks to this stand-in for the Claude API.
let reply;
let sent;
const claude = await listen(async (request, response) => {
  let body = "";
  for await (const chunk of request) body += chunk;
  sent = { url: request.url, headers: request.headers, body: JSON.parse(body) };
  response.writeHead(reply.status ?? 200, { "Content-Type": "application/json" });
  response.end(JSON.stringify(reply.body));
});
const client = new Anthropic({ apiKey: "test", baseURL: claude, maxRetries: 0 });
const site = await listen(createApp({ client }));

function says(text, stop_reason = "end_turn") {
  const content = text === null ? [] : [{ type: "text", text }];
  reply = { body: { id: "msg_1", type: "message", role: "assistant", model: "test", content, stop_reason, usage: {} } };
}

async function ask(body, url = site) {
  const response = await fetch(`${url}/api/guide`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, ...(await response.json()) };
}

const trip = { destination: " Hoi An ", tripStyle: "Comfort" };

test("returns the guide and sends the place to Claude", async () => {
  says(JSON.stringify({ guide: SAMPLE_GUIDE }));
  assert.deepEqual(await ask(trip), { status: 200, guide: SAMPLE_GUIDE, demo: false });
  assert.match(sent.url, /^\/v1\/messages/);
  assert.equal(sent.body.messages[0].content, "Destination: Hoi An\nTrip style: Comfort");
  assert.equal(sent.body.output_config.format.type, "json_schema");
});

test("refuses bad input without calling Claude", async () => {
  sent = null;
  for (const body of [
    {},
    { destination: "  ", tripStyle: "Comfort" },
    { destination: "x".repeat(101), tripStyle: "Comfort" },
    { destination: ["Hoi An"], tripStyle: "Comfort" },
    { destination: "Hoi An", tripStyle: "Free" },
  ]) {
    assert.equal((await ask(body)).status, 400);
  }
  assert.equal(sent, null);
});

test("answers unreadable JSON without a stack trace", async () => {
  const response = await fetch(`${site}/api/guide`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{bad",
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "The request could not be read." });
});

test("says so when the text is not a place", async () => {
  says(JSON.stringify({ guide: null }));
  const answer = await ask(trip);
  assert.equal(answer.status, 422);
  assert.match(answer.error, /doesn't look like a place/);
});

test("handles a refusal", async () => {
  says(null, "refusal");
  assert.equal((await ask(trip)).status, 422);
});

test("never shows a broken or incomplete guide", async () => {
  for (const text of ['{"guide": {"destination": "Hoi', '{"guide": {"destination": "Hoi An"}}']) {
    says(text, "max_tokens");
    const answer = await ask(trip);
    assert.equal(answer.status, 502);
    assert.equal(answer.guide, undefined);
  }
});

test("hides API error details", async () => {
  for (const [status, expected] of [[401, 503], [429, 503], [500, 502]]) {
    reply = { status, body: { type: "error", error: { type: "x", message: "secret detail" } } };
    const answer = await ask(trip);
    assert.equal(answer.status, expected);
    assert.doesNotMatch(answer.error, /secret/);
  }
});

test("says so when the server has no key", async () => {
  const keyless = new Anthropic({ apiKey: null, authToken: null, baseURL: claude });
  const answer = await ask(trip, await listen(createApp({ client: keyless })));
  assert.equal(answer.status, 503);
  assert.match(answer.error, /key is missing/);
});

test("demo mode labels its sample and needs no key", async () => {
  const demo = await listen(createApp({ client: null, demo: true }));
  assert.deepEqual(await ask(trip, demo), { status: 200, guide: SAMPLE_GUIDE, demo: true });
});
