import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encryption for stored integration API keys: AES-256-GCM with a random
 * 12-byte IV per value and the owner's user id as additional authenticated
 * data, so a ciphertext copied to another user's row doesn't decrypt.
 *
 * Format: "v1.<iv>.<tag>.<ciphertext>", each part base64url.
 *
 * The key is INTEGRATIONS_ENCRYPTION_KEY: 32 random bytes as base64 (or 64
 * hex characters). Server only. Changing it makes stored keys unreadable:
 * users then reconnect.
 */

const VERSION = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;

export class IntegrationKeyError extends Error {
  readonly code: "not_configured" | "invalid";
  constructor(code: "not_configured" | "invalid") {
    super(code === "not_configured" ? "INTEGRATIONS_ENCRYPTION_KEY is missing or not 32 bytes" : "stored key could not be decrypted");
    this.code = code;
    this.name = "IntegrationKeyError";
  }
}

/** Parses a 32-byte key from base64/base64url or hex. Null when absent or the wrong length. */
export function parseEncryptionKey(raw: string | undefined | null): Buffer | null {
  const value = raw?.trim();
  if (!value) return null;
  const key = /^[0-9a-f]{64}$/i.test(value) ? Buffer.from(value, "hex") : Buffer.from(value, "base64");
  return key.length === 32 ? key : null;
}

export function encryptionKeyFromEnv(): Buffer {
  const key = parseEncryptionKey(process.env.INTEGRATIONS_ENCRYPTION_KEY);
  if (!key) throw new IntegrationKeyError("not_configured");
  return key;
}

export function isEncryptionConfigured(): boolean {
  return parseEncryptionKey(process.env.INTEGRATIONS_ENCRYPTION_KEY) !== null;
}

export function encryptSecret(plaintext: string, userId: string, key: Buffer = encryptionKeyFromEnv()): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(Buffer.from(userId, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return [VERSION, iv, cipher.getAuthTag(), ciphertext].map((p) => (typeof p === "string" ? p : p.toString("base64url"))).join(".");
}

export function decryptSecret(stored: string, userId: string, key: Buffer = encryptionKeyFromEnv()): string {
  const parts = stored.split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) throw new IntegrationKeyError("invalid");
  const [iv, tag, ciphertext] = parts.slice(1).map((p) => Buffer.from(p, "base64url"));
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) throw new IntegrationKeyError("invalid");
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
    decipher.setAAD(Buffer.from(userId, "utf8"));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  } catch {
    throw new IntegrationKeyError("invalid");
  }
}
