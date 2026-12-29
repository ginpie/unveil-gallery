import { useCallback, useEffect, useRef, useState } from "react";
import { CompletionSheet } from "./components/CompletionSheet";
import { CoverView } from "./components/CoverView";
import { PickerSheet } from "./components/PickerSheet";
import { PlayView } from "./components/PlayView";
import { SettingsSheet } from "./components/SettingsSheet";
import { SignatureSheet } from "./components/SignatureSheet";
import { UnlockSheet } from "./components/UnlockSheet";
import { museById, MUSE_PAGE_COUNT, type MuseId } from "./domain/muses";
import {
  advancePage,
  initialProgress,
  resetPage,
  unlockMuse,
  type Progress,
  type WipeMode,
} from "./domain/progress";
import { loadProgress, saveProgress } from "./domain/storage";
import { galleryAudio } from "./engine/audio";
import { useRoute } from "./hooks/useRoute";

type SimpleSheet = "picker" | "signatures" | "settings";

type SheetState =
  | { kind: "picker" }
  | { kind: "signatures" }
  | { kind: "settings" }
  | { kind: "unlock"; id: MuseId }
  | { kind: "complete"; id: MuseId; isNew: boolean; keyAwarded: boolean; signatureCount: number };

export default function App() {
  const { route, navigate } = useRoute();
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const progressRef = useRef(progress);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [replayTokens, setReplayTokens] = useState<Partial<Record<MuseId, number>>>({});
  const completionTimer = useRef<number | null>(null);

  const applyProgress = useCallback((next: Progress) => {
    progressRef.current = next;
    setProgress(next);
  }, []);

  const clearCompletionTimer = useCallback(() => {
    if (completionTimer.current !== null) {
      window.clearTimeout(completionTimer.current);
      completionTimer.current = null;
    }
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    galleryAudio.setMuted(progress.muted);
  }, [progress.muted]);

  useEffect(() => {
    galleryAudio.setScene(route.name === "page" ? "page" : "home");
  }, [route.name]);

  useEffect(() => {
    const unlockAudio = () => galleryAudio.unlock();
    window.addEventListener("pointerdown", unlockAudio, { once: true, capture: true });
    window.addEventListener("keydown", unlockAudio, { once: true, capture: true });
    return () => {
      window.removeEventListener("pointerdown", unlockAudio, { capture: true });
      window.removeEventListener("keydown", unlockAudio, { capture: true });
    };
  }, []);

  useEffect(() => {
    const syncVisibility = () => galleryAudio.setVisible(!document.hidden);
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => {
      document.removeEventListener("visibilitychange", syncVisibility);
      clearCompletionTimer();
    };
  }, [clearCompletionTimer]);

  useEffect(() => {
    window.scrollTo(0, 0);
    const muse = route.name === "page" ? museById(route.id) : undefined;
    document.title = muse ? `${muse.name} · 一页惊鸿` : "一页惊鸿 · 午夜画册";
  }, [route]);

  const activeMuse = route.name === "page" ? museById(route.id) : undefined;
  const pageAllowed = Boolean(activeMuse && progress.unlocked.includes(activeMuse.id));
  useEffect(() => {
    if (route.name === "page" && !pageAllowed) navigate({ name: "cover" });
  }, [route, pageAllowed, navigate]);

  const closeSheet = useCallback(() => setSheet(null), []);

  const openMuse = useCallback(
    (id: MuseId) => {
      clearCompletionTimer();
      setSheet(null);
      navigate({ name: "page", id });
    },
    [clearCompletionTimer, navigate],
  );

  const openLockedMuse = useCallback(
    (id: MuseId) => {
      clearCompletionTimer();
      setSheet({ kind: "unlock", id });
    },
    [clearCompletionTimer],
  );

  const goCover = useCallback(() => {
    clearCompletionTimer();
    setSheet(null);
    navigate({ name: "cover" });
  }, [clearCompletionTimer, navigate]);

  const openSimpleSheet = useCallback(
    (kind: SimpleSheet) => {
      clearCompletionTimer();
      setSheet({ kind });
    },
    [clearCompletionTimer],
  );

  const handleLayerCleared = useCallback(
    (id: MuseId, total: number) => {
      const current = progressRef.current;
      const wasDone = Boolean(current.pages[id]?.done);
      const result = advancePage(current, id, total);
      if (result.progress !== current) applyProgress(result.progress);
      if (!wasDone && total >= MUSE_PAGE_COUNT && result.progress.pages[id]?.done) {
        clearCompletionTimer();
        const info = {
          id,
          isNew: result.firstCompletion,
          keyAwarded: result.keyAwarded,
          signatureCount: result.signatureCount,
        };
        completionTimer.current = window.setTimeout(() => {
          completionTimer.current = null;
          setSheet({ kind: "complete", ...info });
        }, 900);
      }
    },
    [applyProgress, clearCompletionTimer],
  );

  const handleReplay = useCallback(
    (id: MuseId) => {
      clearCompletionTimer();
      applyProgress(resetPage(progressRef.current, id));
      setReplayTokens((previous) => ({ ...previous, [id]: (previous[id] ?? 0) + 1 }));
      setSheet(null);
    },
    [applyProgress, clearCompletionTimer],
  );

  const handleToggleSound = useCallback(() => {
    const muted = !progressRef.current.muted;
    applyProgress({ ...progressRef.current, muted });
    galleryAudio.setMuted(muted);
    if (!muted) galleryAudio.unlock();
  }, [applyProgress]);

  const handleModeChange = useCallback(
    (mode: WipeMode) => {
      applyProgress({ ...progressRef.current, mode });
    },
    [applyProgress],
  );

  const handleUnlock = useCallback(
    (id: MuseId) => {
      const result = unlockMuse(progressRef.current, id);
      if (!result.unlocked) return;
      applyProgress(result.progress);
      galleryAudio.chime("unlock");
      setSheet(null);
      navigate({ name: "page", id });
    },
    [applyProgress, navigate],
  );

  const handleResetAll = useCallback(() => {
    const next = { ...initialProgress(), muted: progressRef.current.muted };
    applyProgress(next);
    setReplayTokens({});
    clearCompletionTimer();
    setSheet(null);
    navigate({ name: "cover" });
  }, [applyProgress, clearCompletionTimer, navigate]);

  const renderSheet = () => {
    if (!sheet) return null;
    switch (sheet.kind) {
      case "picker":
        return (
          <PickerSheet
            progress={progress}
            onClose={closeSheet}
            onOpenMuse={openMuse}
            onLockedMuse={openLockedMuse}
          />
        );
      case "signatures":
        return <SignatureSheet progress={progress} onClose={closeSheet} />;
      case "settings":
        return (
          <SettingsSheet
            mode={progress.mode}
            muted={progress.muted}
            onClose={closeSheet}
            onToggleSound={handleToggleSound}
            onModeChange={handleModeChange}
            onResetAll={handleResetAll}
          />
        );
      case "unlock": {
        const muse = museById(sheet.id);
        if (!muse) return null;
        return (
          <UnlockSheet muse={muse} keys={progress.keys} onClose={closeSheet} onUnlock={handleUnlock} />
        );
      }
      case "complete": {
        const muse = museById(sheet.id);
        if (!muse) return null;
        return (
          <CompletionSheet
            muse={muse}
            isNew={sheet.isNew}
            keyAwarded={sheet.keyAwarded}
            signatureCount={sheet.signatureCount}
            onClose={closeSheet}
            onReplay={() => handleReplay(sheet.id)}
            onOpenSignatures={() => setSheet({ kind: "signatures" })}
          />
        );
      }
    }
  };

  return (
    <>
      <div className="grain" aria-hidden="true" />
      <div className="app-view" inert={sheet ? true : undefined} aria-hidden={sheet ? true : undefined}>
        {route.name === "page" && activeMuse && pageAllowed ? (
          <PlayView
            key={`${activeMuse.id}:${replayTokens[activeMuse.id] ?? 0}`}
            muse={activeMuse}
            progress={progress}
            replayToken={replayTokens[activeMuse.id] ?? 0}
            onBack={goCover}
            onOpenPicker={() => openSimpleSheet("picker")}
            onOpenMuse={openMuse}
            onLockedMuse={openLockedMuse}
            onLayerCleared={handleLayerCleared}
            onReplay={handleReplay}
            onResetPage={handleReplay}
            onToggleSound={handleToggleSound}
          />
        ) : (
          <CoverView
            progress={progress}
            onOpenMuse={openMuse}
            onLockedMuse={openLockedMuse}
            onOpenSheet={openSimpleSheet}
            onToggleSound={handleToggleSound}
          />
        )}
      </div>
      {renderSheet()}
    </>
  );
}
