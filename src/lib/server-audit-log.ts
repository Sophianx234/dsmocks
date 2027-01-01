import { eq } from "drizzle-orm";
import { getD1Drizzle } from "@/db";
import { storeSettingsTable } from "@/db/schema";
import { getRoleLabel } from "@/lib/rbac";

export type AuditResource =
  | "order"
  | "product"
  | "category"
  | "customer"
  | "delivery"
  | "team"
  | "media";

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resource: AuditResource;
  targetId: string;
  summary: string;
  createdAt: string;
}

const SETTINGS_KEY = "audit_logs";
const MAX_ENTRIES = 500;

async function readLocalAuditFile(): Promise<AuditLogEntry[]> {
  try {
    const fsMod = "node:fs/promises";
    const pathMod = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsMod
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathMod
    )) as typeof import("node:path");
    const filePath = path.join(process.cwd(), ".data", "audit-logs.json");
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AuditLogEntry[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalAuditFile(entries: AuditLogEntry[]): Promise<void> {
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
      path.join(dirPath, "audit-logs.json"),
      JSON.stringify(entries, null, 2),
      "utf8",
    );
  } catch {
    // Ignore on Cloudflare Workers without local filesystem
  }
}

export async function listAuditEvents(): Promise<{
  entries: AuditLogEntry[];
  source: "d1" | "node-file";
}> {
  const db = await getD1Drizzle();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(storeSettingsTable)
        .where(eq(storeSettingsTable.key, SETTINGS_KEY))
        .limit(1);
      if (rows.length > 0 && rows[0].valueJson) {
        const parsed = JSON.parse(rows[0].valueJson) as unknown;
        return {
          entries: Array.isArray(parsed) ? (parsed as AuditLogEntry[]) : [],
          source: "d1",
        };
      }
      return { entries: [], source: "d1" };
    } catch {
      return { entries: [], source: "d1" };
    }
  }

  return { entries: await readLocalAuditFile(), source: "node-file" };
}

/**
 * Appends a structured audit log entry (best-effort so logging never blocks mutations).
 */
export async function recordAuditEvent(params: {
  actor: { fullName?: string; email?: string; role?: string };
  action: string;
  resource: AuditResource;
  targetId?: string;
  summary: string;
}): Promise<void> {
  try {
    const entry: AuditLogEntry = {
      id: `aud-${crypto.randomUUID()}`,
      actorName: params.actor.fullName?.trim() || "Admin User",
      actorEmail: params.actor.email?.trim() || "",
      actorRole: getRoleLabel(params.actor.role),
      action: params.action.trim(),
      resource: params.resource,
      targetId: params.targetId?.trim() || "-",
      summary: params.summary.trim(),
      createdAt: new Date().toISOString(),
    };

    const { entries } = await listAuditEvents();
    const next = [entry, ...entries].slice(0, MAX_ENTRIES);

    const db = await getD1Drizzle();
    if (db) {
      await db
        .insert(storeSettingsTable)
        .values({
          key: SETTINGS_KEY,
          valueJson: JSON.stringify(next),
          updatedAt: entry.createdAt,
        })
        .onConflictDoUpdate({
          target: storeSettingsTable.key,
          set: {
            valueJson: JSON.stringify(next),
            updatedAt: entry.createdAt,
          },
        });
      return;
    }

    await writeLocalAuditFile(next);
  } catch {
    // Audit logging must never crash the primary mutation
  }
}
