/**
 * Rotates AES-256-GCM encryption key for api_keys in a single pass.
 * Usage: OLD_ENCRYPTION_KEY=... NEW_ENCRYPTION_KEY=... npx tsx scripts/rotate-secrets.ts
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function rotateAesGcmCiphertext(
  combinedBase64: string,
  oldKeyBase64: string,
  newKeyBase64: string
): string {
  const oldKey = Buffer.from(oldKeyBase64, "base64");
  const newKey = Buffer.from(newKeyBase64, "base64");
  const raw = Buffer.from(combinedBase64, "base64");

  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(raw.length - 16);
  const ciphertext = raw.subarray(12, raw.length - 16);

  const decipher = createDecipheriv("aes-256-gcm", oldKey, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

  const newIv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", newKey, newIv);
  const newEnc = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const newTag = cipher.getAuthTag();

  return Buffer.concat([newIv, newEnc, newTag]).toString("base64");
}
