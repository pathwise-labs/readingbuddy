"use client";
// Records one spoken answer as 16 kHz mono 16-bit WAV (what Inworld STT expects).
// Stops after ~1 s of quiet once speech starts, or at the time limit.

export interface RecordOptions {
  maxMs?: number;        // hard cap
  waitForSpeechMs?: number; // give up if nothing is said
  silenceMs?: number;    // quiet time that ends the answer
  onLevel?: (level: number) => void;
}
export interface Recording { wav: Blob; heardSpeech: boolean; durationMs: number }

const TARGET_RATE = 16000;
let stream: MediaStream | null = null;

export async function ensureMic(): Promise<void> {
  if (stream && stream.getTracks().every((t) => t.readyState === "live")) return;
  stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
}

export function releaseMic() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}

export async function recordAnswer(opts: RecordOptions = {}): Promise<Recording> {
  const { maxMs = 6000, waitForSpeechMs = 5000, silenceMs = 1000, onLevel } = opts;
  await ensureMic();
  const ctx = new AudioContext();
  const source = ctx.createMediaStreamSource(stream!);
  // ScriptProcessor is deprecated but universally supported and fine for short clips.
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  const started = performance.now();
  let speechAt = 0;
  let lastLoud = 0;
  let noiseFloor = 0.01;

  return new Promise<Recording>((resolve) => {
    const finish = async () => {
      proc.disconnect();
      source.disconnect();
      await ctx.close();
      const pcm = downsample(concat(chunks), ctx.sampleRate, TARGET_RATE);
      resolve({ wav: encodeWav(pcm, TARGET_RATE), heardSpeech: speechAt > 0, durationMs: performance.now() - started });
    };
    proc.onaudioprocess = (e) => {
      const data = new Float32Array(e.inputBuffer.getChannelData(0));
      chunks.push(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      const rms = Math.sqrt(sum / data.length);
      onLevel?.(Math.min(1, rms * 8));
      const now = performance.now() - started;
      if (now < 300) noiseFloor = Math.max(noiseFloor, rms * 1.5); // calibrate on the first moment
      const loud = rms > Math.max(0.02, noiseFloor * 2);
      if (loud) { lastLoud = now; if (!speechAt) speechAt = now; }
      const doneSpeaking = speechAt && now - lastLoud > silenceMs;
      const gaveUp = !speechAt && now > waitForSpeechMs;
      if (doneSpeaking || gaveUp || now > maxMs) { proc.onaudioprocess = null; void finish(); }
    };
    source.connect(proc);
    proc.connect(ctx.destination);
  });
}

function concat(parts: Float32Array[]) {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function downsample(input: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return input;
  const ratio = from / to;
  const out = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio), end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

export function encodeWav(samples: Float32Array, rate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); str(8, "WAVE");
  str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
