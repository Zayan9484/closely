/**
 * Minimal Ogg Opus muxer (RFC 3533 pages, RFC 7845 Opus mapping): wraps the
 * raw Opus packets a WebCodecs AudioEncoder produces into a standard .ogg
 * file any transcription service can read. Pure; unit-tested.
 */

const OPUS_RATE = 48_000;
/** Encoder lookahead of libopus at 48 kHz, the usual pre-skip. */
export const DEFAULT_PRE_SKIP = 312;
const MAX_SEGMENTS = 255;
/** Aim for pages of about this many bytes (several packets each). */
const TARGET_PAGE_BYTES = 4096;

let crcTable: Uint32Array | null = null;
function table(): Uint32Array {
  if (crcTable) return crcTable;
  crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let r = i << 24;
    for (let j = 0; j < 8; j++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
    crcTable[i] = r >>> 0;
  }
  return crcTable;
}

/** Ogg's CRC-32: polynomial 0x04c11db7, not reflected, initial value 0, no final XOR. */
export function oggCrc32(bytes: Uint8Array): number {
  const t = table();
  let crc = 0;
  for (let i = 0; i < bytes.length; i++) crc = ((crc << 8) ^ t[((crc >>> 24) ^ bytes[i]) & 0xff]) >>> 0;
  return crc >>> 0;
}

export function opusHead({ channels, inputSampleRate, preSkip = DEFAULT_PRE_SKIP }: { channels: number; inputSampleRate: number; preSkip?: number }): Uint8Array {
  const head = new Uint8Array(19);
  const view = new DataView(head.buffer);
  head.set(new TextEncoder().encode("OpusHead"), 0);
  head[8] = 1; // version
  head[9] = channels;
  view.setUint16(10, preSkip, true);
  view.setUint32(12, inputSampleRate, true);
  view.setInt16(16, 0, true); // output gain
  head[18] = 0; // channel mapping family 0: mono or stereo
  return head;
}

export function opusTags(vendor = "Closely"): Uint8Array {
  const v = new TextEncoder().encode(vendor);
  const tags = new Uint8Array(8 + 4 + v.length + 4);
  const view = new DataView(tags.buffer);
  tags.set(new TextEncoder().encode("OpusTags"), 0);
  view.setUint32(8, v.length, true);
  tags.set(v, 12);
  view.setUint32(12 + v.length, 0, true); // no user comments
  return tags;
}

/** One Ogg page holding whole packets. `granule` is the 48 kHz sample count at the end of the page. */
export function oggPage({
  packets,
  granule,
  serial,
  sequence,
  bos = false,
  eos = false,
}: {
  packets: Uint8Array[];
  granule: number;
  serial: number;
  sequence: number;
  bos?: boolean;
  eos?: boolean;
}): Uint8Array {
  const lacing: number[] = [];
  for (const p of packets) {
    let n = p.length;
    while (n >= 255) {
      lacing.push(255);
      n -= 255;
    }
    lacing.push(n);
  }
  if (lacing.length > MAX_SEGMENTS) throw new Error("too many segments for one page");
  const bodyLength = packets.reduce((sum, p) => sum + p.length, 0);
  const page = new Uint8Array(27 + lacing.length + bodyLength);
  const view = new DataView(page.buffer);
  page.set([0x4f, 0x67, 0x67, 0x53], 0); // "OggS"
  page[4] = 0; // version
  page[5] = (bos ? 0x02 : 0) | (eos ? 0x04 : 0);
  view.setBigUint64(6, BigInt(Math.max(0, Math.round(granule))), true);
  view.setUint32(14, serial >>> 0, true);
  view.setUint32(18, sequence >>> 0, true);
  view.setUint32(22, 0, true); // CRC, filled in below
  page[26] = lacing.length;
  page.set(lacing, 27);
  let offset = 27 + lacing.length;
  for (const p of packets) {
    page.set(p, offset);
    offset += p.length;
  }
  view.setUint32(22, oggCrc32(page), true);
  return page;
}

const segmentsFor = (p: Uint8Array) => Math.floor(p.length / 255) + 1;

/**
 * A complete Ogg Opus file from encoded packets.
 * `durationsUs` are the packets' durations in microseconds.
 */
export function muxOggOpus({
  packets,
  durationsUs,
  channels,
  inputSampleRate,
  preSkip = DEFAULT_PRE_SKIP,
  head,
  serial = 0x436c6f73, // "Clos"
}: {
  packets: Uint8Array[];
  durationsUs: number[];
  channels: number;
  inputSampleRate: number;
  preSkip?: number;
  /** An OpusHead supplied by the encoder, used instead of building one. */
  head?: Uint8Array;
  serial?: number;
}): Uint8Array[] {
  const pages: Uint8Array[] = [];
  let sequence = 0;
  pages.push(oggPage({ packets: [head ?? opusHead({ channels, inputSampleRate, preSkip })], granule: 0, serial, sequence: sequence++, bos: true }));
  pages.push(oggPage({ packets: [opusTags()], granule: 0, serial, sequence: sequence++ }));

  let granule = 0;
  let batch: Uint8Array[] = [];
  let segments = 0;
  let bytes = 0;
  const flush = (eos: boolean) => {
    pages.push(oggPage({ packets: batch, granule, serial, sequence: sequence++, eos }));
    batch = [];
    segments = 0;
    bytes = 0;
  };
  packets.forEach((packet, i) => {
    const seg = segmentsFor(packet);
    if (batch.length && (segments + seg > MAX_SEGMENTS || bytes + packet.length > TARGET_PAGE_BYTES)) flush(false);
    batch.push(packet);
    segments += seg;
    bytes += packet.length;
    granule += ((durationsUs[i] ?? 20_000) * OPUS_RATE) / 1_000_000;
  });
  flush(true);
  return pages;
}
