export type TeamInviteRole =
  | "Admin"
  | "Store Manager"
  | "Fulfillment Staff"
  | "Support";

export interface TeamInviteRecord {
  id: string;
  name: string;
  email: string;
  role: TeamInviteRole;
  invitedBy: string;
  status: "Pending" | "Accepted" | "Revoked";
  token: string;
  createdAt: string;
}

interface TeamFileState {
  invites: TeamInviteRecord[];
}

let teamWriteQueue: Promise<void> = Promise.resolve();

async function readLocalTeamFile(): Promise<TeamFileState> {
  try {
    const fsModName = "node:fs/promises";
    const pathModName = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsModName
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathModName
    )) as typeof import("node:path");

    const filePath = path.join(process.cwd(), ".data", "team-invites.json");
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<TeamFileState>;
    return {
      invites: Array.isArray(parsed.invites) ? parsed.invites : [],
    };
  } catch {
    return { invites: [] };
  }
}

async function mutateLocalTeamFile<T>(
  mutator: (state: TeamFileState) => T,
): Promise<T> {
  let result!: T;
  const run = async () => {
    const state = await readLocalTeamFile();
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
        path.join(dirPath, "team-invites.json"),
        JSON.stringify(state, null, 2),
        "utf8",
      );
    } catch {
      // Ignore write failures in read-only edge runtimes
    }
  };

  teamWriteQueue = teamWriteQueue.then(run, run);
  await teamWriteQueue;
  return result;
}

export async function listTeamInvites(): Promise<TeamInviteRecord[]> {
  const state = await readLocalTeamFile();
  return state.invites.filter((i) => i.status !== "Revoked");
}

export async function createTeamInvite(input: {
  name: string;
  email: string;
  role: TeamInviteRole;
  invitedBy: string;
}): Promise<TeamInviteRecord> {
  const cleanEmail = input.email.trim().toLowerCase();
  const token = crypto.randomUUID().replace(/-/g, "");
  const record: TeamInviteRecord = {
    id: `inv-${crypto.randomUUID()}`,
    name: input.name.trim(),
    email: cleanEmail,
    role: input.role,
    invitedBy: input.invitedBy,
    status: "Pending",
    token,
    createdAt: new Date().toISOString(),
  };

  await mutateLocalTeamFile((state) => {
    state.invites = state.invites.filter(
      (i) => !(i.email.toLowerCase() === cleanEmail && i.status === "Pending"),
    );
    state.invites.unshift(record);
    return undefined;
  });

  return record;
}

export async function revokeTeamInvite(id: string): Promise<boolean> {
  return mutateLocalTeamFile((state) => {
    const before = state.invites.length;
    state.invites = state.invites.filter((i) => i.id !== id);
    return state.invites.length < before;
  });
}

export async function findPendingInviteByToken(
  token: string,
): Promise<TeamInviteRecord | null> {
  const clean = token.trim();
  if (!clean) return null;
  const state = await readLocalTeamFile();
  return (
    state.invites.find((i) => i.token === clean && i.status === "Pending") ??
    null
  );
}

export async function markTeamInviteAccepted(id: string): Promise<void> {
  await mutateLocalTeamFile((state) => {
    const idx = state.invites.findIndex((i) => i.id === id);
    if (idx >= 0) {
      state.invites[idx] = { ...state.invites[idx], status: "Accepted" };
    }
    return undefined;
  });
}
