import {
  FREE_MUSE_IDS,
  MUSE_PAGE_COUNT,
  MUSES,
  STARTING_KEYS,
  UNLOCK_COST,
  type MuseId,
} from "./muses";

export type WipeMode = "tear" | "scratch";

export interface PageProgress {
  layersCleared: 0 | 1 | 2 | 3;
  done: boolean;
  completedAt?: number;
  clears: number;
}

export interface Progress {
  version: 1;
  keys: number;
  unlocked: MuseId[];
  pages: Partial<Record<MuseId, PageProgress>>;
  signatures: Partial<Record<MuseId, { collectedAt: number }>>;
  muted: boolean;
  mode: WipeMode;
}

export interface LayerResult {
  progress: Progress;
  firstCompletion: boolean;
  keyAwarded: boolean;
  signatureCount: number;
}

export interface UnlockResult {
  progress: Progress;
  unlocked: boolean;
}

export function emptyPage(): PageProgress {
  return { layersCleared: 0, done: false, clears: 0 };
}

export function initialProgress(): Progress {
  const pages: Partial<Record<MuseId, PageProgress>> = {};
  for (const muse of MUSES) pages[muse.id] = emptyPage();
  return {
    version: 1,
    keys: STARTING_KEYS,
    unlocked: [...FREE_MUSE_IDS],
    pages,
    signatures: {},
    muted: false,
    mode: "tear",
  };
}

export function signatureCount(progress: Progress): number {
  return Object.keys(progress.signatures).length;
}

export function completedPages(progress: Progress): number {
  return MUSES.filter((muse) => progress.pages[muse.id]?.done).length;
}

/**
 * Record a layer being lifted. The first time a page reaches three clear
 * layers it earns an autograph and one key; replays never pay out twice.
 */
export function advancePage(progress: Progress, museId: MuseId, cleared: number): LayerResult {
  const nextLayers = Math.max(0, Math.min(MUSE_PAGE_COUNT, Math.round(cleared))) as
    | 0
    | 1
    | 2
    | 3;
  const before = progress.pages[museId] ?? emptyPage();
  const clamped = Math.max(before.layersCleared, nextLayers) as 0 | 1 | 2 | 3;

  if (clamped === before.layersCleared && !(clamped === MUSE_PAGE_COUNT && !before.done)) {
    return {
      progress,
      firstCompletion: false,
      keyAwarded: false,
      signatureCount: signatureCount(progress),
    };
  }

  const alreadySigned = Boolean(progress.signatures[museId]);
  const finishes = clamped === MUSE_PAGE_COUNT && !before.done;
  const page: PageProgress = {
    layersCleared: clamped,
    done: finishes ? true : before.done,
    completedAt: finishes ? Date.now() : before.completedAt,
    clears: finishes ? before.clears + 1 : before.clears,
  };
  const next: Progress = { ...progress, pages: { ...progress.pages, [museId]: page } };

  if (!finishes) {
    return {
      progress: next,
      firstCompletion: false,
      keyAwarded: false,
      signatureCount: signatureCount(next),
    };
  }

  if (!alreadySigned) {
    next.signatures = {
      ...progress.signatures,
      [museId]: { collectedAt: Date.now() },
    };
    next.keys = progress.keys + 1;
  }

  return {
    progress: next,
    firstCompletion: !alreadySigned,
    keyAwarded: !alreadySigned,
    signatureCount: signatureCount(next),
  };
}

/** Put a page back under its veils while keeping its autograph in the book. */
export function resetPage(progress: Progress, museId: MuseId): Progress {
  const before = progress.pages[museId] ?? emptyPage();
  return {
    ...progress,
    pages: {
      ...progress.pages,
      [museId]: { ...before, layersCleared: 0, done: false },
    },
  };
}

export function unlockMuse(progress: Progress, museId: MuseId): UnlockResult {
  if (progress.unlocked.includes(museId) || progress.keys < UNLOCK_COST) {
    return { progress, unlocked: false };
  }
  return {
    progress: {
      ...progress,
      keys: progress.keys - UNLOCK_COST,
      unlocked: [...progress.unlocked, museId],
    },
    unlocked: true,
  };
}

export function milestoneTitle(count: number, isNew: boolean): string {
  if (!isNew) return "再遇惊鸿";
  if (count >= MUSES.length) return "满卷惊鸿";
  if (count >= 4) return "半册风雅";
  if (count >= 2) return "再添一笔";
  return "初见落款";
}

const VALID_MODES: WipeMode[] = ["tear", "scratch"];
const VALID_IDS = new Set<string>(MUSES.map((muse) => muse.id));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Repair anything read from storage so a stale or hand-edited save cannot break the app. */
export function normalizeProgress(raw: unknown): Progress {
  const base = initialProgress();
  if (!isRecord(raw)) return base;

  const unlockedFromRaw = Array.isArray(raw.unlocked)
    ? raw.unlocked.filter((id): id is MuseId => typeof id === "string" && VALID_IDS.has(id))
    : [];
  const unlocked = Array.from(new Set([...FREE_MUSE_IDS, ...unlockedFromRaw]));

  const pages: Partial<Record<MuseId, PageProgress>> = {};
  const rawPages = isRecord(raw.pages) ? raw.pages : {};
  for (const muse of MUSES) {
    const saved = rawPages[muse.id];
    if (!isRecord(saved)) {
      pages[muse.id] = emptyPage();
      continue;
    }
    const layers =
      typeof saved.layersCleared === "number" ? Math.max(0, Math.min(3, Math.floor(saved.layersCleared))) : 0;
    pages[muse.id] = {
      layersCleared: layers as 0 | 1 | 2 | 3,
      done: layers >= 3,
      completedAt: typeof saved.completedAt === "number" ? saved.completedAt : undefined,
      clears: typeof saved.clears === "number" && saved.clears >= 0 ? Math.floor(saved.clears) : 0,
    };
  }

  const signatures: Partial<Record<MuseId, { collectedAt: number }>> = {};
  const rawSignatures = isRecord(raw.signatures) ? raw.signatures : {};
  for (const muse of MUSES) {
    const saved = rawSignatures[muse.id];
    const finished = pages[muse.id]?.done;
    if (isRecord(saved) || finished) {
      const stamp = isRecord(saved) && typeof saved.collectedAt === "number" ? saved.collectedAt : Date.now();
      signatures[muse.id] = { collectedAt: stamp };
      if (pages[muse.id]) pages[muse.id]!.done = true;
    }
  }

  const muted = typeof raw.muted === "boolean" ? raw.muted : false;
  const mode = VALID_MODES.includes(raw.mode as WipeMode) ? (raw.mode as WipeMode) : "tear";
  const keys = typeof raw.keys === "number" && Number.isFinite(raw.keys) ? Math.max(0, Math.floor(raw.keys)) : base.keys;

  return { version: 1, keys, unlocked, pages, signatures, muted, mode };
}
