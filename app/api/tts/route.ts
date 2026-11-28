import { inworldKey, json, rateLimited, sameOrigin } from "@/lib/server/guard";
import { voiceOrDefault } from "@/lib/voices";

export const runtime = "nodejs";

const MODEL = () => process.env.INWORLD_TTS_MODEL || "inworld-tts-2";
const STEER = "[speak warmly and cheerfully at a lively, natural pace, like a fun teacher talking to a five-year-old]";
const SPEAKING_RATE = 1.15; // 1.0 = normal; Inworld allows 0.5–1.5

// Small in-memory cache: most of Reading Buddy's lines repeat, so they cost nothing after the first time.
const cache = new Map<string, Buffer>();
const MAX_CACHE = 400;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const key = inworldKey();
  if (!key) return json({ error: "not_configured" }, 503);
  if (rateLimited(req, "tts", 60)) return json({ error: "slow_down" }, 429);

  let text = "";
  let voice = voiceOrDefault();
  try {
    const body = await req.json();
    text = typeof body?.text === "string" ? body.text.trim() : "";
    voice = voiceOrDefault(body?.voice); // only the five allowed voices
  } catch { /* fall through */ }
  if (!text || text.length > 300) return json({ error: "bad_text" }, 400);
  text = text.replace(/[\[\]<>]/g, ""); // no injected steering or markup from the client

  const cacheKey = `${MODEL()}|${voice}|${text}`;
  let audio = cache.get(cacheKey);
  if (!audio) {
    const model = MODEL();
    const r = await fetch("https://api.inworld.ai/tts/v1/voice", {
      method: "POST",
      headers: { Authorization: `Basic ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        text: model === "inworld-tts-2" ? `${STEER} ${text}` : text,
        voiceId: voice,
        modelId: model,
        audioConfig: { audioEncoding: "MP3", sampleRateHertz: 24000, speakingRate: SPEAKING_RATE },
        ...(model === "inworld-tts-2" ? { deliveryMode: "STABLE" } : {}),
      }),
    });
    if (!r.ok) {
      console.error("Inworld TTS error", r.status, (await r.text()).slice(0, 300));
      return json({ error: "tts_failed" }, 502);
    }
    const j = (await r.json()) as { audioContent?: string };
    if (!j.audioContent) return json({ error: "tts_empty" }, 502);
    audio = Buffer.from(j.audioContent, "base64");
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value!);
    cache.set(cacheKey, audio);
  }
  return new Response(new Uint8Array(audio), {
    headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=86400" },
  });
}
