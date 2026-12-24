import { and, desc, eq, isNull, or } from "drizzle-orm";
import { getD1Drizzle } from "@/db";
import { otpChallengesTable, sessionsTable, usersTable } from "@/db/schema";
import {
  ADMIN_OTP_TTL_MS,
  generateOtpCode,
  generateSecureToken,
  hashOtpCode,
  MAX_OTP_ATTEMPTS,
  RESET_TOKEN_TTL_MS,
  SESSION_TTL_MS,
  VERIFICATION_TOKEN_TTL_MS,
  verifyOtpCodeHash,
} from "@/lib/auth-crypto";

export interface AuthUserRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: string;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  verificationToken: string | null;
  verificationTokenExpiresAt: string | null;
  resetToken: string | null;
  resetTokenExpiresAt: string | null;
  avatarUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicAuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  emailVerified: boolean;
  avatarUrl: string;
  createdAt: string;
}

export interface AuthSessionRecord {
  id: string;
  userId: string;
  token: string;
  expiresAt: string;
  createdAt: string;
}

export type OtpPurpose = "admin_login" | "password_reset";

export interface OtpChallengeRecord {
  id: string;
  userId: string;
  email: string;
  purpose: OtpPurpose;
  codeHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
}

interface LocalAuthFileState {
  users: AuthUserRecord[];
  sessions: AuthSessionRecord[];
  otpChallenges: OtpChallengeRecord[];
}

export function toPublicAuthUser(user: AuthUserRecord): PublicAuthUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    emailVerified: user.emailVerified,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  };
}

let authWriteQueue: Promise<void> = Promise.resolve();

async function readLocalAuthFile(): Promise<LocalAuthFileState> {
  try {
    const fsModName = "node:fs/promises";
    const pathModName = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsModName
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathModName
    )) as typeof import("node:path");

    const filePath = path.join(process.cwd(), ".data", "auth-store.json");
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalAuthFileState>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      otpChallenges: Array.isArray(parsed.otpChallenges)
        ? parsed.otpChallenges
        : [],
    };
  } catch {
    return { users: [], sessions: [], otpChallenges: [] };
  }
}

async function mutateLocalAuthFile<T>(
  mutator: (state: LocalAuthFileState) => T,
): Promise<T> {
  let result!: T;
  const run = async () => {
    const state = await readLocalAuthFile();
    result = mutator(state);
    try {
      const fsModName = "node:fs/promises";
      const pathModName = "node:path";
      const fs = (await import(
        /* webpackIgnore: true */ /* @vite-ignore */ fsModName
      )) as typeof import("node:fs/promises");
      const path = (await import(
        /* webpackIgnore: true */ /* @vite-ignore */ pathModName
      )) as typeof import("node:path");

      const dirPath = path.join(process.cwd(), ".data");
      await fs.mkdir(dirPath, { recursive: true });
      await fs.writeFile(
        path.join(dirPath, "auth-store.json"),
        JSON.stringify(state, null, 2),
        "utf8",
      );
    } catch {
      // Ignore write failures in read-only edge sandboxes
    }
  };

  authWriteQueue = authWriteQueue.then(run, run);
  await authWriteQueue;
  return result;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "").trim();
}

export async function findUserByEmailOrPhone(
  identifier: string,
): Promise<AuthUserRecord | null> {
  const trimmed = identifier.trim();
  if (!trimmed) return null;

  const lowerEmail = normalizeEmail(trimmed);
  const cleanedPhone = normalizePhone(trimmed);

  const db = await getD1Drizzle();
  if (db) {
    const rows = await db
      .select()
      .from(usersTable)
      .where(
        cleanedPhone && !trimmed.includes("@")
          ? or(
              eq(usersTable.email, lowerEmail),
              eq(usersTable.phone, trimmed),
              eq(usersTable.phone, cleanedPhone),
            )
          : eq(usersTable.email, lowerEmail),
      )
      .limit(1);

    return (rows[0] as AuthUserRecord | undefined) ?? null;
  }

  const state = await readLocalAuthFile();
  return (
    state.users.find(
      (u) =>
        u.email.toLowerCase() === lowerEmail ||
        (cleanedPhone &&
          !trimmed.includes("@") &&
          normalizePhone(u.phone) === cleanedPhone),
    ) ?? null
  );
}

export async function findUserById(id: string): Promise<AuthUserRecord | null> {
  const db = await getD1Drizzle();
  if (db) {
    const rows = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, id))
      .limit(1);
    return (rows[0] as AuthUserRecord | undefined) ?? null;
  }

  const state = await readLocalAuthFile();
  return state.users.find((u) => u.id === id) ?? null;
}

export async function findUserByVerificationToken(
  token: string,
): Promise<AuthUserRecord | null> {
  const clean = token.trim();
  if (!clean) return null;

  const db = await getD1Drizzle();
  if (db) {
    const rows = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.verificationToken, clean))
      .limit(1);
    return (rows[0] as AuthUserRecord | undefined) ?? null;
  }

  const state = await readLocalAuthFile();
  return state.users.find((u) => u.verificationToken === clean) ?? null;
}

export async function createUserRecord(input: {
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  role?: string;
  emailVerified?: boolean;
}): Promise<{ user: AuthUserRecord; persistedToD1: boolean }> {
  const nowIso = new Date().toISOString();
  const isPreVerified = Boolean(input.emailVerified);
  const verificationToken = isPreVerified ? null : generateSecureToken(24);
  const verificationTokenExpiresAt = isPreVerified
    ? null
    : new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS).toISOString();

  const newUser: AuthUserRecord = {
    id: `usr-${crypto.randomUUID()}`,
    fullName: input.fullName.trim(),
    email: normalizeEmail(input.email),
    phone: input.phone.trim(),
    passwordHash: input.passwordHash,
    role: input.role?.trim() || "customer",
    emailVerified: isPreVerified,
    emailVerifiedAt: isPreVerified ? nowIso : null,
    verificationToken,
    verificationTokenExpiresAt,
    resetToken: null,
    resetTokenExpiresAt: null,
    avatarUrl: "/imgs/products/p-2.jpg",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const db = await getD1Drizzle();
  if (db) {
    await db.insert(usersTable).values(newUser);
    return { user: newUser, persistedToD1: true };
  }

  await mutateLocalAuthFile((state) => {
    state.users.unshift(newUser);
  });

  return { user: newUser, persistedToD1: false };
}

export async function refreshVerificationToken(
  userId: string,
): Promise<{ user: AuthUserRecord | null; token: string }> {
  const nowIso = new Date().toISOString();
  const token = generateSecureToken(24);
  const expiresAt = new Date(
    Date.now() + VERIFICATION_TOKEN_TTL_MS,
  ).toISOString();

  const db = await getD1Drizzle();
  if (db) {
    await db
      .update(usersTable)
      .set({
        verificationToken: token,
        verificationTokenExpiresAt: expiresAt,
        updatedAt: nowIso,
      })
      .where(eq(usersTable.id, userId));

    const updated = await findUserById(userId);
    return { user: updated, token };
  }

  const updated = await mutateLocalAuthFile((state) => {
    const idx = state.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    state.users[idx] = {
      ...state.users[idx],
      verificationToken: token,
      verificationTokenExpiresAt: expiresAt,
      updatedAt: nowIso,
    };
    return state.users[idx];
  });

  return { user: updated, token };
}

export async function markUserEmailVerified(
  userId: string,
): Promise<AuthUserRecord | null> {
  const nowIso = new Date().toISOString();

  const db = await getD1Drizzle();
  if (db) {
    await db
      .update(usersTable)
      .set({
        emailVerified: true,
        emailVerifiedAt: nowIso,
        verificationToken: null,
        verificationTokenExpiresAt: null,
        updatedAt: nowIso,
      })
      .where(eq(usersTable.id, userId));

    return findUserById(userId);
  }

  return mutateLocalAuthFile((state) => {
    const idx = state.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    state.users[idx] = {
      ...state.users[idx],
      emailVerified: true,
      emailVerifiedAt: nowIso,
      verificationToken: null,
      verificationTokenExpiresAt: null,
      updatedAt: nowIso,
    };
    return state.users[idx];
  });
}

export async function createSessionRecord(
  userId: string,
): Promise<AuthSessionRecord> {
  const nowIso = new Date().toISOString();
  const session: AuthSessionRecord = {
    id: `ses-${crypto.randomUUID()}`,
    userId,
    token: generateSecureToken(32),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    createdAt: nowIso,
  };

  const db = await getD1Drizzle();
  if (db) {
    await db.insert(sessionsTable).values(session);
    return session;
  }

  await mutateLocalAuthFile((state) => {
    state.sessions.unshift(session);
  });

  return session;
}

export async function getSessionWithUser(
  token: string,
): Promise<{ session: AuthSessionRecord; user: AuthUserRecord } | null> {
  const clean = token.trim();
  if (!clean) return null;

  const db = await getD1Drizzle();
  if (db) {
    const sessionRows = await db
      .select()
      .from(sessionsTable)
      .where(eq(sessionsTable.token, clean))
      .limit(1);
    const session = sessionRows[0] as AuthSessionRecord | undefined;
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      await db.delete(sessionsTable).where(eq(sessionsTable.id, session.id));
      return null;
    }

    const user = await findUserById(session.userId);
    if (!user) return null;
    return { session, user };
  }

  const state = await readLocalAuthFile();
  const session = state.sessions.find((s) => s.token === clean);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    await mutateLocalAuthFile((st) => {
      st.sessions = st.sessions.filter((s) => s.id !== session.id);
    });
    return null;
  }

  const user = state.users.find((u) => u.id === session.userId);
  if (!user) return null;
  return { session, user };
}

export async function deleteSessionByToken(token: string): Promise<void> {
  const clean = token.trim();
  if (!clean) return;

  const db = await getD1Drizzle();
  if (db) {
    await db.delete(sessionsTable).where(eq(sessionsTable.token, clean));
    return;
  }

  await mutateLocalAuthFile((state) => {
    state.sessions = state.sessions.filter((s) => s.token !== clean);
  });
}

export async function deleteAllSessionsForUser(userId: string): Promise<void> {
  const db = await getD1Drizzle();
  if (db) {
    await db.delete(sessionsTable).where(eq(sessionsTable.userId, userId));
    return;
  }

  await mutateLocalAuthFile((state) => {
    state.sessions = state.sessions.filter((s) => s.userId !== userId);
  });
}

export async function updateUserPasswordHash(
  userId: string,
  newPasswordHash: string,
): Promise<AuthUserRecord | null> {
  const nowIso = new Date().toISOString();

  const db = await getD1Drizzle();
  if (db) {
    await db
      .update(usersTable)
      .set({
        passwordHash: newPasswordHash,
        resetToken: null,
        resetTokenExpiresAt: null,
        updatedAt: nowIso,
      })
      .where(eq(usersTable.id, userId));
    return findUserById(userId);
  }

  return mutateLocalAuthFile((state) => {
    const idx = state.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    state.users[idx] = {
      ...state.users[idx],
      passwordHash: newPasswordHash,
      resetToken: null,
      resetTokenExpiresAt: null,
      updatedAt: nowIso,
    };
    return state.users[idx];
  });
}

export async function issuePasswordResetToken(
  userId: string,
): Promise<{ resetToken: string; expiresAt: string }> {
  const resetToken = generateSecureToken(24);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();
  const nowIso = new Date().toISOString();

  const db = await getD1Drizzle();
  if (db) {
    await db
      .update(usersTable)
      .set({
        resetToken,
        resetTokenExpiresAt: expiresAt,
        updatedAt: nowIso,
      })
      .where(eq(usersTable.id, userId));
    return { resetToken, expiresAt };
  }

  await mutateLocalAuthFile((state) => {
    const idx = state.users.findIndex((u) => u.id === userId);
    if (idx >= 0) {
      state.users[idx] = {
        ...state.users[idx],
        resetToken,
        resetTokenExpiresAt: expiresAt,
        updatedAt: nowIso,
      };
    }
  });

  return { resetToken, expiresAt };
}

export async function findUserByResetToken(
  resetToken: string,
): Promise<AuthUserRecord | null> {
  const clean = resetToken.trim();
  if (!clean) return null;

  const db = await getD1Drizzle();
  if (db) {
    const rows = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.resetToken, clean))
      .limit(1);
    return (rows[0] as AuthUserRecord | undefined) ?? null;
  }

  const state = await readLocalAuthFile();
  return state.users.find((u) => u.resetToken === clean) ?? null;
}

/**
 * Invalidates prior unconsumed OTPs for the same user+purpose and creates a fresh hashed 6-digit OTP challenge.
 */
export async function createOtpChallenge(input: {
  userId: string;
  email: string;
  purpose: OtpPurpose;
}): Promise<{ challenge: OtpChallengeRecord; code: string }> {
  const id = `otp-${crypto.randomUUID()}`;
  const code = generateOtpCode();
  const codeHash = await hashOtpCode(code, id);
  const nowIso = new Date().toISOString();
  const ttlMs =
    input.purpose === "admin_login" ? ADMIN_OTP_TTL_MS : RESET_TOKEN_TTL_MS;
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  const normalizedEmail = normalizeEmail(input.email);

  const challenge: OtpChallengeRecord = {
    id,
    userId: input.userId,
    email: normalizedEmail,
    purpose: input.purpose,
    codeHash,
    attempts: 0,
    maxAttempts: MAX_OTP_ATTEMPTS,
    expiresAt,
    consumedAt: null,
    createdAt: nowIso,
  };

  const db = await getD1Drizzle();
  if (db) {
    await db
      .update(otpChallengesTable)
      .set({ consumedAt: nowIso })
      .where(
        and(
          eq(otpChallengesTable.userId, input.userId),
          eq(otpChallengesTable.purpose, input.purpose),
          isNull(otpChallengesTable.consumedAt),
        ),
      );
    await db.insert(otpChallengesTable).values(challenge);
    return { challenge, code };
  }

  await mutateLocalAuthFile((state) => {
    state.otpChallenges = state.otpChallenges.map((c) =>
      c.userId === input.userId &&
      c.purpose === input.purpose &&
      !c.consumedAt
        ? { ...c, consumedAt: nowIso }
        : c,
    );
    state.otpChallenges.unshift(challenge);
  });

  return { challenge, code };
}

export async function findOtpChallengeById(
  challengeId: string,
): Promise<OtpChallengeRecord | null> {
  const clean = challengeId.trim();
  if (!clean) return null;

  const db = await getD1Drizzle();
  if (db) {
    const rows = await db
      .select()
      .from(otpChallengesTable)
      .where(eq(otpChallengesTable.id, clean))
      .limit(1);
    return (rows[0] as OtpChallengeRecord | undefined) ?? null;
  }

  const state = await readLocalAuthFile();
  return state.otpChallenges.find((c) => c.id === clean) ?? null;
}

export async function findLatestActiveOtpByEmail(
  email: string,
  purpose: OtpPurpose,
): Promise<OtpChallengeRecord | null> {
  const normalizedEmail = normalizeEmail(email);

  const db = await getD1Drizzle();
  if (db) {
    const rows = await db
      .select()
      .from(otpChallengesTable)
      .where(
        and(
          eq(otpChallengesTable.email, normalizedEmail),
          eq(otpChallengesTable.purpose, purpose),
          isNull(otpChallengesTable.consumedAt),
        ),
      )
      .orderBy(desc(otpChallengesTable.createdAt))
      .limit(1);
    return (rows[0] as OtpChallengeRecord | undefined) ?? null;
  }

  const state = await readLocalAuthFile();
  return (
    state.otpChallenges.find(
      (c) =>
        c.email === normalizedEmail &&
        c.purpose === purpose &&
        !c.consumedAt,
    ) ?? null
  );
}

export type OtpVerificationResult =
  | { ok: true; challenge: OtpChallengeRecord }
  | {
      ok: false;
      reason: "not_found" | "consumed" | "expired" | "locked" | "invalid";
      remainingAttempts?: number;
      error: string;
    };

export async function verifyAndConsumeOtpChallenge(input: {
  challenge: OtpChallengeRecord;
  submittedCode: string;
}): Promise<OtpVerificationResult> {
  const { challenge, submittedCode } = input;
  const cleanCode = submittedCode.replace(/\D/g, "");

  if (challenge.consumedAt) {
    return {
      ok: false,
      reason: "consumed",
      error: "This verification code has already been used. Request a new one.",
    };
  }

  if (new Date(challenge.expiresAt).getTime() <= Date.now()) {
    return {
      ok: false,
      reason: "expired",
      error: "This verification code has expired. Please request a new code.",
    };
  }

  if (challenge.attempts >= challenge.maxAttempts) {
    return {
      ok: false,
      reason: "locked",
      remainingAttempts: 0,
      error:
        "Too many incorrect attempts. Please request a new verification code.",
    };
  }

  const matches =
    cleanCode.length === 6 &&
    (await verifyOtpCodeHash(cleanCode, challenge.id, challenge.codeHash));

  const db = await getD1Drizzle();

  if (!matches) {
    const nextAttempts = challenge.attempts + 1;
    const remaining = Math.max(0, challenge.maxAttempts - nextAttempts);

    if (db) {
      await db
        .update(otpChallengesTable)
        .set({ attempts: nextAttempts })
        .where(eq(otpChallengesTable.id, challenge.id));
    } else {
      await mutateLocalAuthFile((state) => {
        const idx = state.otpChallenges.findIndex((c) => c.id === challenge.id);
        if (idx >= 0) {
          state.otpChallenges[idx] = {
            ...state.otpChallenges[idx],
            attempts: nextAttempts,
          };
        }
      });
    }

    return {
      ok: false,
      reason: remaining === 0 ? "locked" : "invalid",
      remainingAttempts: remaining,
      error:
        remaining === 0
          ? "Too many incorrect attempts. Please request a new verification code."
          : `Incorrect code. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} remaining.`,
    };
  }

  const consumedAt = new Date().toISOString();
  if (db) {
    await db
      .update(otpChallengesTable)
      .set({ consumedAt })
      .where(eq(otpChallengesTable.id, challenge.id));
  } else {
    await mutateLocalAuthFile((state) => {
      const idx = state.otpChallenges.findIndex((c) => c.id === challenge.id);
      if (idx >= 0) {
        state.otpChallenges[idx] = {
          ...state.otpChallenges[idx],
          consumedAt,
        };
      }
    });
  }

  return {
    ok: true,
    challenge: { ...challenge, consumedAt },
  };
}
