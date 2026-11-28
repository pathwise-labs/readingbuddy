import { inworldKey, json } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

/** Tells the client whether Inworld is set up, so it can fall back to demo mode. */
export function GET() {
  const on = !!inworldKey();
  return json({ tts: on, stt: on });
}
