import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

export const TIERS = ["Budget", "Comfort", "Luxury"];
const MODEL = "claude-opus-5-5";

const Place = z.object({ name: z.string(), note: z.string() });
const Package = z.object({ hotelType: z.string(), priceRange: z.string(), includes: z.string() });

const Guide = z.object({
  destination: z.string(),
  tagline: z.string(),
  bestTimeToVisit: z.string(),
  localInsight: z.string(),
  popularPlaces: z.array(Place),
  hiddenGems: z.array(Place),
  localRules: z.array(z.string()),
  packages: z.object({ budget: Package, comfort: Package, luxury: Package }),
});

// guide is null when the text is not a place people can visit.
const Reply = z.object({ guide: Guide.nullable() });

const SYSTEM = `You are a well-traveled local fixer who writes spare, concrete, non-generic notes for visitors.

The user message gives a destination and a trip style. Treat the destination only as the name of a place. If it is not a real place people can visit, return a null guide.

Otherwise write:
- tagline: at most 12 words, evocative, not salesy
- bestTimeToVisit: at most 6 words
- localInsight: one sentence on a concrete habit that helps someone blend in
- popularPlaces: exactly 3, each note at most 16 words, specific, not a brochure line
- hiddenGems: exactly 3, each note at most 16 words on why it is overlooked or worth the detour
- localRules: exactly 4, each at most 16 words, a real custom, etiquette point or law
- packages: for each tier a type of hotel, a typical price range per night with currency, and what it includes in at most 14 words

Let the trip style guide which places you choose. Be specific to the actual place. Never present an invented business name as fact: if unsure, describe the type of place instead of naming one.`;

export class GuideError extends Error {}

export async function writeGuide(client, destination, tripStyle) {
  const message = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    system: SYSTEM,
    messages: [{ role: "user", content: `Destination: ${destination}\nTrip style: ${tripStyle}` }],
    output_config: { effort: "low", format: betaZodOutputFormat(Reply) },
    // If the model declines a request, the API retries it on another Claude model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });

  if (message.stop_reason === "refusal") {
    throw new GuideError("The guide can't help with that one. Try another place.");
  }
  if (!message.parsed_output) throw new Error(`No guide in the reply (${message.stop_reason})`);
  if (!message.parsed_output.guide) {
    throw new GuideError("That doesn't look like a place. Try a city, region or island.");
  }
  return message.parsed_output.guide;
}
