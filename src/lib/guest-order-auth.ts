import { getCloudflareEnv } from "@/db";

interface StoredOtpRecord {
  email: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

const MEMORY_OTP_STORE = new Map<string, StoredOtpRecord>();
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;
const TRACKING_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

async function resolveSigningSecret(): Promise<string> {
  const cfEnv = await getCloudflareEnv();
  const secret =
    process.env.SESSION_SECRET?.trim() ||
    cfEnv?.PAYSTACK_SECRET_KEY?.trim() ||
    process.env.PAYSTACK_SECRET_KEY?.trim() ||
    "dsmocks-guest-order-signing-fallback";
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod ? padded + "=".repeat(4 - mod) : padded;
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function signPayload(payloadB64: string, secret: string): Promise<string> {
  const keyData = new TextEncoder().encode(secret);
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    new TextEncoder().encode(payloadB64),
  );
  return toBase64Url(new Uint8Array(sig));
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createOrderTrackingToken(email: string): Promise<string> {
  const normalizedEmail = email.trim().toLowerCase();
  const exp = Date.now() + TRACKING_TOKEN_TTL_MS;
  const payloadJson = JSON.stringify({ email: normalizedEmail, exp });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payloadJson));
  const secret = await resolveSigningSecret();
  const signature = await signPayload(payloadB64, secret);
  return `${payloadB64}.${signature}`;
}

export async function verifyOrderTrackingToken(
  token: string,
): Promise<{ email: string } | null> {
  const parts = token.trim().split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, signature] = parts;
  if (!payloadB64 || !signature) return null;

  const secret = await resolveSigningSecret();
  const expectedSig = await signPayload(payloadB64, secret);
  if (!timingSafeEqualStr(signature, expectedSig)) return null;

  try {
    const jsonText = new TextDecoder().decode(fromBase64Url(payloadB64));
    const parsed = JSON.parse(jsonText) as { email?: string; exp?: number };
    if (
      !parsed.email ||
      typeof parsed.exp !== "number" ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return { email: parsed.email.trim().toLowerCase() };
  } catch {
    return null;
  }
}

async function readLocalOtpFile(): Promise<Record<string, StoredOtpRecord>> {
  try {
    const fsMod = "node:fs/promises";
    const pathMod = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsMod
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathMod
    )) as typeof import("node:path");
    const filePath = path.join(process.cwd(), ".data", "guest-order-otps.json");
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Record<string, StoredOtpRecord>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeLocalOtpFile(
  data: Record<string, StoredOtpRecord>,
): Promise<void> {
  try {
    const fsMod = "node:fs/promises";
    const pathMod = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsMod
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathMod
    )) as typeof import("node:path");
    const dirPath = path.join(process.cwd(), ".data");
    await fs.mkdir(dirPath, { recursive: true });
    await fs.writeFile(
      path.join(dirPath, "guest-order-otps.json"),
      JSON.stringify(data, null, 2),
      "utf8",
    );
  } catch {
    // Ignore when running on Workers without local filesystem
  }
}

export async function createGuestOrderOtp(email: string): Promise<string> {
  const normalizedEmail = email.trim().toLowerCase();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = await sha256Hex(`${normalizedEmail}:${code}`);
  const record: StoredOtpRecord = {
    email: normalizedEmail,
    codeHash,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
  };

  MEMORY_OTP_STORE.set(normalizedEmail, record);
  const localMap = await readLocalOtpFile();
  localMap[normalizedEmail] = record;
  await writeLocalOtpFile(localMap);

  return code;
}

export async function verifyGuestOrderOtp(
  email: string,
  code: string,
): Promise<{ ok: boolean; error?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanCode = code.replace(/\D/g, "").slice(0, 6);
  if (cleanCode.length !== 6) {
    return { ok: false, error: "Enter the 6-digit verification code." };
  }

  const localMap = await readLocalOtpFile();
  const record =
    localMap[normalizedEmail] ?? MEMORY_OTP_STORE.get(normalizedEmail);

  if (!record) {
    return {
      ok: false,
      error: "No active code found for this email. Request a new code.",
    };
  }

  if (Date.now() > record.expiresAt) {
    delete localMap[normalizedEmail];
    MEMORY_OTP_STORE.delete(normalizedEmail);
    await writeLocalOtpFile(localMap);
    return { ok: false, error: "That code has expired. Please request a new one." };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    delete localMap[normalizedEmail];
    MEMORY_OTP_STORE.delete(normalizedEmail);
    await writeLocalOtpFile(localMap);
    return {
      ok: false,
      error: "Too many incorrect attempts. Please request a new code.",
    };
  }

  const candidateHash = await sha256Hex(`${normalizedEmail}:${cleanCode}`);
  if (!timingSafeEqualStr(candidateHash, record.codeHash)) {
    record.attempts += 1;
    localMap[normalizedEmail] = record;
    MEMORY_OTP_STORE.set(normalizedEmail, record);
    await writeLocalOtpFile(localMap);
    return { ok: false, error: "Incorrect code. Please check your email and try again." };
  }

  // Consume OTP once used
  delete localMap[normalizedEmail];
  MEMORY_OTP_STORE.delete(normalizedEmail);
  await writeLocalOtpFile(localMap);

  return { ok: true };
}
