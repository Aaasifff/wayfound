import { useState } from "react";
import {
  Compass,
  MapPin,
  Footprints,
  ScrollText,
  Tent,
  Loader2,
  AlertTriangle,
  Shuffle,
  Sparkles,
} from "lucide-react";

const INK = "#1B2B22";
const PARCHMENT = "#EFEAE0";
const CLAY = "#B5533C";
const AMBER = "#D98E3D";
const SAGE = "#76876C";
const CHARCOAL = "#2A2A26";

const SURPRISES = [
  "Hoi An, Vietnam",
  "Tbilisi, Georgia",
  "Oaxaca, Mexico",
  "Ladakh, India",
  "Faroe Islands",
  "Matera, Italy",
  "Jeju, South Korea",
  "Cartagena, Colombia",
];

const TIERS = ["Budget", "Comfort", "Luxury"];

function ContourLines({ color, opacity = 0.18, flip = false }) {
  return (
    <svg
      viewBox="0 0 800 220"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full"
      style={{ opacity, transform: flip ? "scaleY(-1)" : "none" }}
    >
      <path
        d="M0,40 C120,10 220,70 340,45 C460,20 540,80 660,50 C720,35 760,55 800,40"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
      />
      <path
        d="M0,90 C140,60 240,120 360,95 C480,70 560,130 680,100 C730,88 770,105 800,92"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
      />
      <path
        d="M0,140 C130,115 250,170 370,145 C500,118 580,175 700,148 C740,140 770,150 800,142"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
      />
      <path
        d="M0,190 C150,165 260,210 380,188 C500,165 590,215 720,192 C750,186 775,195 800,190"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
      />
    </svg>
  );
}

function Seal({ children, size = 64 }) {
  return (
    <div
      className="flex items-center justify-center text-center shrink-0 select-none"
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        border: `1.5px dashed ${AMBER}`,
        transform: "rotate(-8deg)",
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: size < 56 ? 9 : 10,
        letterSpacing: "0.04em",
        color: AMBER,
        padding: 4,
        lineHeight: 1.1,
      }}
    >
      {children}
    </div>
  );
}

export default function App() {
  const [destination, setDestination] = useState("");
  const [tripStyle, setTripStyle] = useState("Comfort");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  async function explore(place) {
    const target = (place ?? destination).trim();
    if (!target) {
      setError("Tell me where you're headed first.");
      return;
    }
    setLoading(true);
    setError(null);
    setData(null);

    const system = `You are a well-traveled local fixer who writes spare, concrete, non-generic notes for visitors. Respond with ONLY raw JSON, no markdown fences, no commentary, matching exactly this shape:
{"destination":"string","tagline":"string, max 12 words, evocative not salesy","bestTimeToVisit":"string, max 6 words","localInsight":"one sentence, concrete habit or behavior that helps someone blend in like a local","popularPlaces":[{"name":"string","note":"max 16 words, specific, not a brochure line"} x3],"hiddenGems":[{"name":"string","note":"max 16 words, why it's overlooked or what makes it worth the detour"} x3],"localRules":[{"rule":"max 16 words, a real custom, etiquette point, or legal rule worth knowing"} x4],"packages":[{"tier":"Budget","hotelType":"string","priceRange":"string per night with currency","includes":"max 14 words"},{"tier":"Comfort","hotelType":"string","priceRange":"string per night with currency","includes":"max 14 words"},{"tier":"Luxury","hotelType":"string","priceRange":"string per night with currency","includes":"max 14 words"}]}
Be specific to the actual place. Never invent fake business names presented as certain fact; if unsure, describe the type of place instead of naming one.`;

    const user = `Destination: ${target}. Traveler's preferred trip style for emphasis: ${tripStyle}.`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system,
          messages: [{ role: "user", content: user }],
        }),
      });

      if (!response.ok) throw new Error("Request failed");
      const json = await response.json();
      const text = json.content
        .map((block) => (block.type === "text" ? block.text : ""))
        .join("");

      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start === -1 || end === -1) throw new Error("No JSON in response");
      const parsed = JSON.parse(text.slice(start, end + 1));
      setData(parsed);
    } catch (e) {
      setError("Couldn't reach the guide. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  function surpriseMe() {
    const pick = SURPRISES[Math.floor(Math.random() * SURPRISES.length)];
    setDestination(pick);
    explore(pick);
  }

  return (
    <div
      style={{
        backgroundColor: PARCHMENT,
        color: CHARCOAL,
        fontFamily: "'IBM Plex Sans', sans-serif",
        minHeight: "100vh",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
        .wf-serif { font-family: 'Fraunces', serif; }
        .wf-mono { font-family: 'IBM Plex Mono', monospace; }
        .wf-compass { animation: wf-spin 1.6s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .wf-compass { animation: none; }
        }
        @keyframes wf-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .wf-focus:focus-visible { outline: 2px solid ${INK}; outline-offset: 2px; }
      `}</style>

      {/* Hero */}
      <header
        className="relative overflow-hidden px-6 sm:px-10 pt-12 pb-16"
        style={{ backgroundColor: INK, color: PARCHMENT }}
      >
        <ContourLines color={SAGE} opacity={0.25} />
        <div className="relative max-w-3xl mx-auto">
          <div className="flex items-center gap-2 mb-8">
            <Compass size={20} style={{ color: AMBER }} />
            <span className="wf-mono text-xs tracking-widest uppercase" style={{ color: SAGE }}>
              Wayfound — a field guide, drafted on demand
            </span>
          </div>

          <h1 className="wf-serif text-4xl sm:text-5xl font-semibold leading-tight mb-4">
            Go like you already live there.
          </h1>
          <p className="text-base sm:text-lg mb-9 max-w-xl" style={{ color: "#CFCBBE" }}>
            Name a place. Get the waypoints worth seeing, the quiet trails locals keep to
            themselves, the customs worth knowing, and a trip built to your style.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              explore();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Where to — city, region, island…"
              className="wf-focus flex-1 px-4 py-3 text-sm sm:text-base rounded-none border"
              style={{
                backgroundColor: PARCHMENT,
                color: CHARCOAL,
                borderColor: SAGE,
              }}
            />
            <select
              value={tripStyle}
              onChange={(e) => setTripStyle(e.target.value)}
              className="wf-focus px-3 py-3 text-sm border wf-mono"
              style={{ backgroundColor: PARCHMENT, color: CHARCOAL, borderColor: SAGE }}
            >
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {t} trip
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={loading}
              className="wf-focus px-6 py-3 text-sm font-medium tracking-wide uppercase disabled:opacity-60"
              style={{ backgroundColor: AMBER, color: INK }}
            >
              Chart the route
            </button>
          </form>

          <button
            onClick={surpriseMe}
            disabled={loading}
            className="wf-focus mt-4 inline-flex items-center gap-2 text-sm underline disabled:opacity-60"
            style={{ color: "#CFCBBE" }}
          >
            <Shuffle size={14} /> surprise me with somewhere
          </button>
        </div>
      </header>

      {/* Body */}
      <main className="max-w-3xl mx-auto px-6 sm:px-10 py-12">
        {loading && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <Loader2 size={28} className="animate-spin" style={{ color: AMBER }} />
            <p className="wf-mono text-sm" style={{ color: SAGE }}>
              scouting trails and asking around…
            </p>
          </div>
        )}

        {error && !loading && (
          <div
            className="flex items-start gap-3 p-5 border mb-10"
            style={{ borderColor: CLAY, backgroundColor: "#F7E9E3" }}
          >
            <AlertTriangle size={20} style={{ color: CLAY }} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1" style={{ color: CLAY }}>
                Lost the trail
              </p>
              <p className="text-sm" style={{ color: CHARCOAL }}>
                {error}
              </p>
            </div>
          </div>
        )}

        {!data && !loading && !error && (
          <div className="text-center py-16">
            <Footprints size={28} className="mx-auto mb-3" style={{ color: SAGE }} />
            <p className="text-sm" style={{ color: SAGE }}>
              Nothing charted yet — enter a destination above to begin.
            </p>
          </div>
        )}

        {data && !loading && (
          <div className="space-y-14">
            {/* Overview */}
            <section>
              <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
                <h2 className="wf-serif text-3xl font-semibold">{data.destination}</h2>
                <span
                  className="wf-mono text-xs uppercase tracking-wide px-3 py-1 border"
                  style={{ borderColor: SAGE, color: SAGE }}
                >
                  best time · {data.bestTimeToVisit}
                </span>
              </div>
              <p className="wf-serif italic text-lg mb-4" style={{ color: CHARCOAL }}>
                {data.tagline}
              </p>
              <div className="flex items-start gap-2 text-sm" style={{ color: SAGE }}>
                <Sparkles size={16} className="mt-0.5 shrink-0" />
                <span>{data.localInsight}</span>
              </div>
            </section>

            <hr style={{ borderColor: "#D8D2C2" }} />

            {/* Popular places */}
            <section>
              <h3 className="wf-mono text-xs uppercase tracking-widest mb-5" style={{ color: SAGE }}>
                Popular waypoints
              </h3>
              <div className="grid sm:grid-cols-3 gap-4">
                {data.popularPlaces?.map((p, i) => (
                  <div key={i} className="p-4 border" style={{ borderColor: "#D8D2C2" }}>
                    <MapPin size={16} style={{ color: AMBER }} className="mb-2" />
                    <p className="font-semibold text-sm mb-1">{p.name}</p>
                    <p className="text-sm" style={{ color: CHARCOAL }}>
                      {p.note}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Hidden gems */}
            <section>
              <h3 className="wf-mono text-xs uppercase tracking-widest mb-5" style={{ color: SAGE }}>
                Hidden trails
              </h3>
              <div className="grid sm:grid-cols-3 gap-4">
                {data.hiddenGems?.map((p, i) => (
                  <div
                    key={i}
                    className="p-4 border border-dashed"
                    style={{ borderColor: AMBER, backgroundColor: "#F8F4EA" }}
                  >
                    <Footprints size={16} style={{ color: CLAY }} className="mb-2" />
                    <p className="font-semibold text-sm mb-1">{p.name}</p>
                    <p className="text-sm" style={{ color: CHARCOAL }}>
                      {p.note}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Local rules */}
            <section>
              <h3 className="wf-mono text-xs uppercase tracking-widest mb-5" style={{ color: SAGE }}>
                Customs & rules worth knowing
              </h3>
              <div className="p-5 border" style={{ borderColor: INK, backgroundColor: "#F4F1E8" }}>
                <div className="flex items-center gap-2 mb-4">
                  <ScrollText size={16} style={{ color: INK }} />
                  <span className="wf-mono text-xs uppercase tracking-wide">field notice</span>
                </div>
                <ul className="space-y-2.5">
                  {data.localRules?.map((r, i) => (
                    <li key={i} className="text-sm flex gap-2">
                      <span style={{ color: CLAY }}>—</span>
                      <span>{r.rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Packages */}
            <section>
              <h3 className="wf-mono text-xs uppercase tracking-widest mb-5" style={{ color: SAGE }}>
                Trip packages
              </h3>
              <div className="grid sm:grid-cols-3 gap-4">
                {data.packages?.map((pkg, i) => {
                  const active = pkg.tier === tripStyle;
                  return (
                    <div
                      key={i}
                      className="relative p-5 border flex flex-col gap-2"
                      style={{
                        borderColor: active ? INK : "#D8D2C2",
                        borderWidth: active ? 2 : 1,
                        backgroundColor: active ? "#fff" : "transparent",
                      }}
                    >
                      <div
                        className="absolute -top-3 -right-3"
                        style={{ backgroundColor: PARCHMENT }}
                      >
                        <Seal size={56}>{pkg.tier}</Seal>
                      </div>
                      <Tent size={16} style={{ color: AMBER }} />
                      <p className="font-semibold text-sm">{pkg.hotelType}</p>
                      <p className="wf-mono text-sm" style={{ color: CLAY }}>
                        {pkg.priceRange}
                      </p>
                      <p className="text-sm" style={{ color: CHARCOAL }}>
                        {pkg.includes}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      <footer
        className="px-6 sm:px-10 py-8 text-center wf-mono text-xs"
        style={{ color: SAGE, borderTop: "1px solid #D8D2C2" }}
      >
        Routes and tips are AI-drafted starting points — confirm hours, prices, and
        rules locally before you go.
      </footer>
    </div>
  );
}
