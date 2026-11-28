import { inworldKey, json, rateLimited, sameOrigin } from "@/lib/server/guard";
import { itemById } from "@/lib/curriculum";
import { scoreItem } from "@/lib/scoring";

export const runtime = "nodejs";

const MODEL = () => process.env.INWORLD_STT_MODEL || "inworld/inworld-stt-1";
const MAX_BYTES = 1_000_000; // ~30 s of 16 kHz WAV; answers are a few seconds

/**
 * Receives one WAV clip of the child reading, transcribes it with Inworld STT and scores it.
 * The audio is only held in memory for this request and never stored (PRD: privacy).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const key = inworldKey();
  if (!key) return json({ error: "not_configured" }, 503);
  if (rateLimited(req, "stt", 40)) return json({ error: "slow_down" }, 429);

  const item = itemById(new URL(req.url).searchParams.get("item") ?? "");
  if (!item) return json({ error: "unknown_item" }, 400);

  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length < 100 || buf.length > MAX_BYTES || buf.toString("ascii", 0, 4) !== "RIFF") {
    return json({ error: "bad_audio" }, 400);
  }

  const r = await fetch("https://api.inworld.ai/stt/v1/transcribe", {
    method: "POST",
    headers: { Authorization: `Basic ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      transcribeConfig: {
        modelId: MODEL(),
        audioEncoding: "LINEAR16",
        language: "en",
        sampleRateHertz: 16000,
        numberOfChannels: 1,
      },
      audioData: { content: buf.toString("base64") },
    }),
  });
  if (!r.ok) {
    console.error("Inworld STT error", r.status, (await r.text()).slice(0, 300));
    return json({ error: "stt_failed" }, 502);
  }
  const j = (await r.json()) as { transcription?: { transcript?: string } };
  const transcript = (j.transcription?.transcript ?? "").trim().slice(0, 200);
  return json({ transcript, result: scoreItem(item, transcript) });
}
