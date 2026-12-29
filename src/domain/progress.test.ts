import { describe, expect, it } from "vitest";
import { FREE_MUSE_IDS, STARTING_KEYS, UNLOCK_COST } from "./muses";
import {
  advancePage,
  initialProgress,
  milestoneTitle,
  normalizeProgress,
  resetPage,
  signatureCount,
  unlockMuse,
} from "./progress";

describe("gallery progress", () => {
  it("starts with two free pages and two welcome keys", () => {
    const progress = initialProgress();
    expect(progress.unlocked).toEqual([...FREE_MUSE_IDS]);
    expect(progress.keys).toBe(STARTING_KEYS);
    expect(signatureCount(progress)).toBe(0);
  });

  it("moves through three layers without rewarding early", () => {
    let progress = initialProgress();
    for (const cleared of [1, 2]) {
      const result = advancePage(progress, "suhe", cleared);
      progress = result.progress;
      expect(result.firstCompletion).toBe(false);
      expect(result.keyAwarded).toBe(false);
      expect(result.progress.pages.suhe?.layersCleared).toBe(cleared);
    }
    expect(signatureCount(progress)).toBe(0);
    expect(progress.keys).toBe(STARTING_KEYS);
  });

  it("awards an autograph and exactly one key at completion", () => {
    let progress = initialProgress();
    const first = advancePage(progress, "suhe", 3);
    expect(first.firstCompletion).toBe(true);
    expect(first.keyAwarded).toBe(true);
    expect(first.signatureCount).toBe(1);
    expect(first.progress.keys).toBe(STARTING_KEYS + 1);
    expect(first.progress.signatures.suhe).toBeDefined();
    expect(first.progress.pages.suhe?.done).toBe(true);

    progress = first.progress;
    const repeat = advancePage(progress, "suhe", 3);
    expect(repeat.progress).toBe(progress);
    expect(repeat.firstCompletion).toBe(false);
    expect(repeat.keyAwarded).toBe(false);
    expect(signatureCount(repeat.progress)).toBe(1);
  });

  it("keeps the autograph when a page is put back under its veils", () => {
    const completed = advancePage(initialProgress(), "tinglan", 3).progress;
    const reset = resetPage(completed, "tinglan");
    expect(reset.pages.tinglan?.layersCleared).toBe(0);
    expect(reset.pages.tinglan?.done).toBe(false);
    expect(reset.signatures.tinglan).toBeDefined();

    const replay = advancePage(reset, "tinglan", 3);
    expect(replay.firstCompletion).toBe(false);
    expect(replay.keyAwarded).toBe(false);
    expect(replay.progress.keys).toBe(completed.keys);
    expect(replay.progress.pages.tinglan?.clears).toBe(2);
  });

  it("only unlocks a sealed page when a key is available", () => {
    const start = initialProgress();
    const unlocked = unlockMuse(start, "yunxiu");
    expect(unlocked.unlocked).toBe(true);
    expect(unlocked.progress.keys).toBe(STARTING_KEYS - UNLOCK_COST);
    expect(unlocked.progress.unlocked).toContain("yunxiu");

    const again = unlockMuse(unlocked.progress, "yunxiu");
    expect(again.unlocked).toBe(false);
    expect(again.progress).toBe(unlocked.progress);

    const empty = { ...start, keys: 0 };
    const refused = unlockMuse(empty, "bailu");
    expect(refused.unlocked).toBe(false);
    expect(refused.progress).toBe(empty);
  });

  it("gives milestone titles to new signatures but not replays", () => {
    expect(milestoneTitle(1, true)).toBe("初见落款");
    expect(milestoneTitle(2, true)).toBe("再添一笔");
    expect(milestoneTitle(4, true)).toBe("半册风雅");
    expect(milestoneTitle(8, true)).toBe("满卷惊鸿");
    expect(milestoneTitle(8, false)).toBe("再遇惊鸿");
    expect(milestoneTitle(8, true)).not.toBe(milestoneTitle(4, true));
  });

  it("repairs bad saves and drops unknown pages", () => {
    const repaired = normalizeProgress({
      keys: -8,
      unlocked: ["suhe", "not-a-muse", "suhe"],
      pages: {
        suhe: { layersCleared: 99, clears: 3 },
        baymax: { layersCleared: 3 },
      },
      signatures: { suhe: { collectedAt: 12 } },
      muted: "yes",
      mode: "nonsense",
    });
    expect(repaired.keys).toBe(0);
    expect(repaired.unlocked).toEqual(["suhe", "tinglan"]);
    expect(repaired.pages.suhe?.layersCleared).toBe(3);
    expect(repaired.pages.suhe?.done).toBe(true);
    expect(repaired.signatures.suhe).toEqual({ collectedAt: 12 });
    expect(repaired.pages).not.toHaveProperty("baymax");
    expect(repaired.muted).toBe(false);
    expect(repaired.mode).toBe("tear");
    expect(normalizeProgress("garbage")).toEqual(initialProgress());
  });
});
