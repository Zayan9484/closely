/**
 * Reads the text of a Word (.docx) file without a library: a .docx is a ZIP
 * archive whose main text is in word/document.xml. Uses the platform's
 * DecompressionStream (browsers and Node 18+). ZIP64 and encrypted archives
 * aren't supported; Word doesn't produce them for ordinary documents.
 */

import { docxXmlToText } from "@/lib/transcript-files";

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
const MAX_XML_BYTES = 50 * 1024 * 1024;

export class DocxError extends Error {}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** One file's bytes from a ZIP archive, or null when it isn't there. */
export async function readZipEntry(zip: Uint8Array, name: string): Promise<Uint8Array | null> {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  // End of central directory: 22 bytes plus an optional comment of up to 64 KB.
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 22 - 0xffff); i--) {
    if (view.getUint32(i, true) === EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new DocxError("not a zip archive");
  const entries = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  for (let n = 0; n < entries; n++) {
    if (p + 46 > zip.length || view.getUint32(p, true) !== CENTRAL) throw new DocxError("corrupt central directory");
    const flags = view.getUint16(p + 8, true);
    const method = view.getUint16(p + 10, true);
    const compressedSize = view.getUint32(p + 20, true);
    const size = view.getUint32(p + 24, true);
    const nameLength = view.getUint16(p + 28, true);
    const extraLength = view.getUint16(p + 30, true);
    const commentLength = view.getUint16(p + 32, true);
    const localOffset = view.getUint32(p + 42, true);
    const entryName = decoder.decode(zip.subarray(p + 46, p + 46 + nameLength));
    p += 46 + nameLength + extraLength + commentLength;
    if (entryName !== name) continue;

    if (flags & 1) throw new DocxError("encrypted");
    if (size > MAX_XML_BYTES) throw new DocxError("entry too large");
    if (localOffset + 30 > zip.length || view.getUint32(localOffset, true) !== LOCAL) throw new DocxError("corrupt local header");
    const start = localOffset + 30 + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true);
    const data = zip.subarray(start, start + compressedSize);
    if (data.length !== compressedSize) throw new DocxError("truncated entry");
    if (method === 0) return data;
    if (method === 8) return inflateRaw(data);
    throw new DocxError(`unsupported compression ${method}`);
  }
  return null;
}

/** The text of a .docx file, one line per paragraph. Throws DocxError when it can't be read. */
export async function readDocxText(bytes: Uint8Array): Promise<string> {
  const xml = await readZipEntry(bytes, "word/document.xml");
  if (!xml) throw new DocxError("no word/document.xml");
  return docxXmlToText(new TextDecoder().decode(xml));
}
