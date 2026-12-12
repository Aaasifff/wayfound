# Wayfound

![CI](https://github.com/Aaasifff/wayfound/actions/workflows/ci.yml/badge.svg)

![Wayfound in demo mode](docs/screenshot.png)

Type a place and get a short field guide: sights, quieter spots, local customs and a rough budget
for three trip styles. Claude writes the guide, a small server checks its shape, and a React page
shows it.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
npm run build
npm start
```

Open <http://localhost:3000>.

Real guides need access to the Claude API, which is paid. Copy `.env.example` to `.env` and add
your key. To look around without a key, set `WAYFOUND_DEMO=1` in `.env`: the page then always shows
one hand-written sample and says so.

While editing the page, run `npm run dev` next to `npm start`.

## How it works

```text
React page  ->  POST /api/guide  ->  Express server  ->  Claude API
```

- **The key stays on the server.** The page only ever talks to `/api/guide`.
- **Claude must answer in a fixed shape.** The server sends a schema (structured outputs) and
  checks the reply with Zod, so a cut-off or incomplete guide is never shown.
- **Places only.** Claude returns an empty guide when the text is not a real place, and the page
  asks for another one.
- **Plain errors.** A missing key, a rate limit, a refusal and an outage each get a clear message.
  The details stay in the server log.

| File | Purpose |
| --- | --- |
| `src/App.jsx` | The page |
| `server/guide.js` | Prompt, schema and the Claude call |
| `server/app.js` | Input checks and error messages |
| `server/sample.js` | The demo guide |

## Tests

```bash
npm test
```

The tests send the real Claude SDK to a stand-in server, so they need no key and cost nothing. They
cover good guides, bad input, refusals, cut-off replies, API errors and demo mode. They do not
judge how good Claude's guides are.

## Limits

- Guides come from the model's own knowledge, with no live search. Prices, hours and rules can be
  wrong or out of date, so check them before you travel.
- The server accepts connections from this computer only. Add sign-in and a rate limit before
  putting it online, because every guide spends the key's credit.

## Background

Wayfound began as a single-file Claude artifact, which is the first commit. That version only
worked inside Claude's own viewer.
