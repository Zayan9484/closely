/**
 * Browser-only audio helpers for the upload form: read a recording's length,
 * and shrink a recording that is over the 50 MB storage cap to speech-quality
 * Opus (mono, 16 kHz, 24 kbps, about 11 MB per hour) with the browser's
 * built-in Web Audio and WebCodecs APIs. Nothing leaves the browser here.
 */

import { muxOggOpus } from "@/lib/audio/ogg-opus";

const TARGET_RATE = 16_000;
const BITRATE = 24_000;
/** Samples per AudioData handed to the encoder (1 s at 16 kHz). */
const CHUNK = TARGET_RATE;

export class CompressionError extends Error {
  constructor(
    readonly code: "unsupported" | "decode" | "encode" | "memory",
    message: string
  ) {
    super(message);
    this.name = "CompressionError";
  }
}

/** Recording length in seconds from the browser's media element, or null when it can't tell. */
export function readDuration(file: Blob): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement("audio");
    let done = false;
    const finish = (value: number | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 15_000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) return finish(audio.duration);
      // Some files (often WAV or M4A without a duration header) report Infinity
      // until the end is sought once.
      audio.ondurationchange = () => Number.isFinite(audio.duration) && finish(audio.duration);
      audio.currentTime = 1e9;
    };
    audio.onerror = () => finish(null);
    audio.src = url;
  });
}

async function supportedConfig(): Promise<AudioEncoderConfig | null> {
  if (typeof AudioEncoder === "undefined" || typeof OfflineAudioContext === "undefined") return null;
  const config: AudioEncoderConfig = { codec: "opus", sampleRate: TARGET_RATE, numberOfChannels: 1, bitrate: BITRATE };
  try {
    const { supported } = await AudioEncoder.isConfigSupported(config);
    return supported ? config : null;
  } catch {
    return null;
  }
}

export async function canCompress(): Promise<boolean> {
  return (await supportedConfig()) !== null;
}

/**
 * Re-encodes a recording as mono 16 kHz Opus in an Ogg file.
 * `onProgress` receives 0–1. Returns the new file and the recording's length.
 */
export async function compressRecording(file: Blob, onProgress?: (fraction: number) => void): Promise<{ blob: Blob; seconds: number }> {
  const config = await supportedConfig();
  if (!config) throw new CompressionError("unsupported", "This browser can't compress audio. Use a current Chrome, Edge, Firefox or Safari, or upload a file under 50 MB.");

  let decoded: AudioBuffer;
  try {
    const bytes = await file.arrayBuffer();
    // Decoding into a 16 kHz context resamples on the way in, which keeps memory down.
    decoded = await new OfflineAudioContext(1, 1, TARGET_RATE).decodeAudioData(bytes);
  } catch (err) {
    if (err instanceof RangeError || (err instanceof Error && /memory|allocation/i.test(err.message))) {
      throw new CompressionError("memory", "This recording is too large to compress in the browser. Export a smaller copy (e.g. MP3 at 64 kbps) and try again.");
    }
    throw new CompressionError("decode", "We couldn't read this recording. Try exporting it as MP3 or M4A.");
  }
  onProgress?.(0.1);

  const channels = Array.from({ length: decoded.numberOfChannels }, (_, c) => decoded.getChannelData(c));
  const total = decoded.length;
  const packets: Uint8Array[] = [];
  const durations: number[] = [];
  let description: Uint8Array | undefined;
  let failure: unknown = null;

  const encoder = new AudioEncoder({
    output: (chunk, metadata) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      packets.push(data);
      durations.push(chunk.duration ?? 20_000);
      const desc = metadata?.decoderConfig?.description;
      if (!description && desc) {
        const bytes = ArrayBuffer.isView(desc) ? new Uint8Array(desc.buffer, desc.byteOffset, desc.byteLength) : new Uint8Array(desc);
        // Use the encoder's own OpusHead (it knows its pre-skip) when it supplies one.
        if (bytes.length >= 19 && new TextDecoder().decode(bytes.subarray(0, 8)) === "OpusHead") description = bytes.slice();
      }
    },
    error: (e) => {
      failure = e;
    },
  });
  encoder.configure(config);

  for (let offset = 0; offset < total && !failure; offset += CHUNK) {
    const frames = Math.min(CHUNK, total - offset);
    const mono = new Float32Array(frames);
    for (const ch of channels) for (let i = 0; i < frames; i++) mono[i] += ch[offset + i] / channels.length;
    const data = new AudioData({
      format: "f32",
      sampleRate: TARGET_RATE,
      numberOfFrames: frames,
      numberOfChannels: 1,
      timestamp: Math.round((offset / TARGET_RATE) * 1_000_000),
      data: mono,
    });
    encoder.encode(data);
    data.close();
    // Let the encoder drain and the page stay responsive.
    if (encoder.encodeQueueSize > 50) await new Promise((r) => setTimeout(r, 0));
    if ((offset / CHUNK) % 30 === 0) onProgress?.(0.1 + 0.85 * (offset / total));
  }
  try {
    await encoder.flush();
  } catch (err) {
    failure ??= err;
  }
  encoder.close();
  if (failure) throw new CompressionError("encode", "Compressing this recording failed. Try exporting it as MP3 or M4A under 50 MB.");

  const pages = muxOggOpus({ packets, durationsUs: durations, channels: 1, inputSampleRate: TARGET_RATE, head: description });
  onProgress?.(1);
  return { blob: new Blob(pages as BlobPart[], { type: "audio/ogg" }), seconds: decoded.duration };
}
