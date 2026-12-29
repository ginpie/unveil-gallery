import { initialProgress, normalizeProgress, type Progress } from "./progress";

const STORAGE_KEY = "unveil-gallery:progress:v1";

export function loadProgress(): Progress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialProgress();
    return normalizeProgress(JSON.parse(raw) as unknown);
  } catch {
    return initialProgress();
  }
}

export function saveProgress(progress: Progress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* The game stays playable when storage is unavailable. */
  }
}
