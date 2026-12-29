import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { artLayers, isRemoteArtUrl } from "../config/art";
import { MUSE_PAGE_COUNT, MUSES, pageLabel } from "../domain/muses";
import type { Muse, MuseId } from "../domain/muses";
import type { Progress } from "../domain/progress";
import { galleryAudio } from "../engine/audio";
import { loadImages } from "../engine/loadImages";
import { WipeEngine } from "../engine/wipeEngine";
import { Artwork } from "./Artwork";
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  GridIcon,
  LockIcon,
  RestoreIcon,
  SoundOffIcon,
  SoundOnIcon,
  SparkIcon,
} from "./Icons";
import { SignatureStamp } from "./SignatureStamp";

interface PlayViewProps {
  muse: Muse;
  progress: Progress;
  replayToken: number;
  onBack: () => void;
  onOpenPicker: () => void;
  onOpenMuse: (id: MuseId) => void;
  onLockedMuse: (id: MuseId) => void;
  onLayerCleared: (id: MuseId, total: number) => void;
  onReplay: (id: MuseId) => void;
  onResetPage: (id: MuseId) => void;
  onToggleSound: () => void;
}

const VEIL_NAMES = ["墨稿", "淡彩", "薄金"] as const;

type LoadErrorKind = "missing" | "failed";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function ArtErrorNotice({ kind, onRetry }: { kind: LoadErrorKind; onRetry?: () => void }) {
  return (
    <div className="stage-error" role="alert">
      <p>{kind === "missing" ? "这一页的图片地址还没有填写。" : "这一页暂时没有冲洗出来。"}</p>
      {kind === "missing" ? (
        <p className="stage-error-hint">
          请在 <code>src/config/art.ts</code> 填入这一页四张图的线上地址，然后重新打开画页。
        </p>
      ) : (
        <>
          <p className="stage-error-hint">图片地址可能填错、加载失败，或图床不允许外链。</p>
          {onRetry ? (
            <button type="button" className="btn btn-paper" onClick={onRetry}>
              再试一次
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

export function PlayView({
  muse,
  progress,
  replayToken,
  onBack,
  onOpenPicker,
  onOpenMuse,
  onLockedMuse,
  onLayerCleared,
  onReplay,
  onResetPage,
  onToggleSound,
}: PlayViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<WipeEngine | null>(null);
  const lastHapticAt = useRef(0);
  const modeRef = useRef(progress.mode);
  modeRef.current = progress.mode;

  // PlayView is deliberately remounted (via a replay token) when a page is
  // restarted, so this snapshot decides whether the session begins as a
  // finished print or as a fresh set of veils.
  const initialPage = useRef(progress.pages[muse.id]).current;
  const wasDoneOnMount = useRef(Boolean(initialPage?.done)).current;
  const startCleared = useRef(initialPage?.layersCleared ?? 0).current;

  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [loadError, setLoadError] = useState<LoadErrorKind | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const page = progress.pages[muse.id];
  const cleared = page?.layersCleared ?? 0;
  const done = Boolean(page?.done);
  const settled = done || wasDoneOnMount;
  const visibleLayer = Math.min(MUSE_PAGE_COUNT - 1, cleared) as 0 | 1 | 2;
  const veilNumber = Math.min(MUSE_PAGE_COUNT, cleared + 1);
  const layerWord = VEIL_NAMES[visibleLayer];
  const nextMuse = MUSES[(muse.order % MUSES.length + MUSES.length) % MUSES.length] ?? MUSES[0]!;
  const nextUnlocked = progress.unlocked.includes(nextMuse.id);

  useEffect(() => {
    if (wasDoneOnMount) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let engine: WipeEngine | null = null;
    setReady(false);
    setLoadError(null);
    setStarted(false);

    const sources = artLayers(muse.id).slice(startCleared);
    if (sources.some((source) => !source)) {
      console.warn(
        `[unveil] Missing artwork URL for "${muse.id}". Fill the four addresses in src/config/art.ts.`,
      );
      setLoadError("missing");
      return;
    }
    loadImages(sources)
      .then((images) => {
        if (cancelled) return;
        try {
          engine = new WipeEngine({
            canvas,
            images,
            alreadyCleared: startCleared,
            mode: modeRef.current,
            accent: muse.accent,
            reducedMotion: prefersReducedMotion(),
            callbacks: {
              onStart: () => setStarted(true),
              onLayerCleared: (total) => {
                galleryAudio.chime(total >= MUSE_PAGE_COUNT ? "done" : "layer");
                onLayerCleared(muse.id, total);
              },
              onScratch: (intensity) => {
                galleryAudio.scratch(intensity);
                const now = performance.now();
                if (
                  typeof navigator !== "undefined" &&
                  "vibrate" in navigator &&
                  now - lastHapticAt.current > 55
                ) {
                  lastHapticAt.current = now;
                  try {
                    navigator.vibrate(Math.round(5 + intensity * 5));
                  } catch {
                    /* Vibration is optional. */
                  }
                }
              },
            },
          });
          engineRef.current = engine;
          setReady(true);
        } catch {
          if (!cancelled) setLoadError("failed");
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError("failed");
      });

    return () => {
      cancelled = true;
      engine?.destroy();
      if (engineRef.current === engine) engineRef.current = null;
    };
    // A new replay token or a fresh load attempt remounts the engine. The
    // snapshot values above are intentionally read only when the page mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muse.id, replayToken, loadAttempt, wasDoneOnMount]);

  useEffect(() => {
    engineRef.current?.setMode(progress.mode);
  }, [progress.mode]);

  const placeCursor = (event: ReactPointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current;
    if (!frame || event.pointerType !== "mouse") return;
    const rect = frame.getBoundingClientRect();
    frame.style.setProperty("--cursor-x", `${event.clientX - rect.left}px`);
    frame.style.setProperty("--cursor-y", `${event.clientY - rect.top}px`);
    frame.dataset.cursor = "in";
  };

  const clearCursor = () => {
    const frame = frameRef.current;
    if (frame) delete frame.dataset.cursor;
  };

  const finalSrc = artLayers(muse.id)[3];
  const finalIsRemote = finalSrc ? isRemoteArtUrl(finalSrc) : false;
  const finalActionLabel = finalIsRemote ? "打开终稿" : "保存画页";
  const downloadName = `一页惊鸿-${pageLabel(muse.order)}-${muse.name}.webp`;
  const showLoading = !ready && !wasDoneOnMount && loadError === null;

  const handleToolReset = () => {
    if (done) onReplay(muse.id);
    else onResetPage(muse.id);
  };

  return (
    <div
      className="play-view"
      style={{ "--accent": muse.accent, "--glow": muse.glow } as CSSProperties}
    >
      <header className="play-top">
        <button type="button" className="pill back-pill" onClick={onBack} aria-label="返回画册">
          <ArrowLeftIcon size={18} />
          <span>画册</span>
        </button>
        <div className="play-heading">
          <small>第 {pageLabel(muse.order)} 页</small>
          <span>{muse.name}</span>
        </div>
        <div className="top-actions">
          {settled && finalSrc ? (
            <a
              className="icon-btn"
              href={finalSrc}
              target={finalIsRemote ? "_blank" : undefined}
              rel={finalIsRemote ? "noopener noreferrer" : undefined}
              download={finalIsRemote ? undefined : downloadName}
              aria-label={finalActionLabel}
              title={finalActionLabel}
            >
              <DownloadIcon size={19} />
            </a>
          ) : null}
          <button
            type="button"
            className="icon-btn"
            aria-label={done ? "再擦一次" : "复原这一页"}
            title={done ? "再擦一次" : "复原这一页"}
            onClick={handleToolReset}
          >
            <RestoreIcon size={19} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={progress.muted ? "开启声音" : "静音"}
            aria-pressed={!progress.muted}
            onClick={onToggleSound}
          >
            {progress.muted ? <SoundOffIcon size={19} /> : <SoundOnIcon size={19} />}
          </button>
        </div>
      </header>

      <main className="play-main">
        <div className="album-shell">
          <div
            ref={frameRef}
            className={[
              "album-frame",
              settled ? "is-done" : "",
              showLoading ? "is-loading" : "",
              started ? "is-started" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onPointerMove={placeCursor}
            onPointerLeave={() => {
              clearCursor();
              const frame = frameRef.current;
              if (frame) delete frame.dataset.pressing;
            }}
            onPointerDown={() => {
              if (frameRef.current) frameRef.current.dataset.pressing = "true";
            }}
            onPointerUp={() => {
              if (frameRef.current) delete frameRef.current.dataset.pressing;
            }}
            onPointerCancel={() => {
              if (frameRef.current) delete frameRef.current.dataset.pressing;
            }}
          >
            {wasDoneOnMount ? (
              <>
                <Artwork
                  muse={muse}
                  layer={3}
                  eager
                  className="final-art"
                  alt={`${muse.name}的终稿画作`}
                />
                <span className="frame-vignette" aria-hidden="true" />
                <span className="veil-pill is-complete">
                  <span>三层已启</span>
                  <i aria-hidden="true" />
                  <span>终稿</span>
                </span>
                <span className="frame-signed-note">这一页已有落款</span>
                <SignatureStamp muse={muse} className="frame-signature" />
                {!finalSrc ? <ArtErrorNotice kind="missing" /> : null}
              </>
            ) : (
              <>
                {!ready ? (
                  <Artwork
                    muse={muse}
                    layer={visibleLayer}
                    eager
                    className={`stage-placeholder${loadError ? " is-hidden" : ""}`}
                    alt=""
                  />
                ) : null}
                <canvas
                  ref={canvasRef}
                  className="tear-canvas"
                  aria-label={`${muse.name}的画页。按住并滑动，擦开三层薄纱。`}
                  onContextMenu={(event) => event.preventDefault()}
                />
                <span className="frame-vignette" aria-hidden="true" />
                <span className={`veil-pill${settled ? " is-complete" : ""}`}>
                  <span>{settled ? "三层已启" : `薄纱 ${veilNumber} / 3`}</span>
                  <i aria-hidden="true" />
                  <span>{settled ? "终稿" : layerWord}</span>
                </span>
                {!settled && !started && ready ? (
                  <span className="wipe-cue" aria-hidden="true">
                    <span className="cue-track">
                      <span className="cue-dot" />
                    </span>
                    <span>按住滑动，擦开这一层</span>
                  </span>
                ) : null}
                {!settled && ready ? (
                  <span className="frame-hint" aria-hidden="true">
                    <SparkIcon size={11} />
                    擦开八成，薄纱会自己落下
                  </span>
                ) : null}
                {loadError ? (
                  <ArtErrorNotice
                    kind={loadError}
                    onRetry={
                      loadError === "failed" ? () => setLoadAttempt((attempt) => attempt + 1) : undefined
                    }
                  />
                ) : null}
                {settled ? (
                  <>
                    <span className="frame-signed-note">这一页已有落款</span>
                    <SignatureStamp muse={muse} className="frame-signature" />
                  </>
                ) : null}
              </>
            )}
          </div>
        </div>

        <nav className="stage-nav" aria-label="画页切换">
          <button type="button" className="btn btn-coral stage-choose" onClick={onOpenPicker}>
            <GridIcon size={17} />
            换一幅
          </button>
          <button
            type="button"
            className={`stage-next${nextUnlocked ? "" : " is-locked"}`}
            onClick={() => (nextUnlocked ? onOpenMuse(nextMuse.id) : onLockedMuse(nextMuse.id))}
            aria-label={`下一幅，${nextMuse.name}${nextUnlocked ? "" : "，尚未开启"}`}
          >
            <span className="next-kicker">下一幅</span>
            {nextUnlocked ? (
              <Artwork muse={nextMuse} layer={1} className="next-thumb" />
            ) : (
              <span className="next-thumb next-thumb--locked" aria-hidden="true">
                <LockIcon size={14} />
              </span>
            )}
            <span className="next-name">{nextMuse.name}</span>
            {nextUnlocked ? <ChevronRightIcon size={17} /> : <LockIcon size={14} />}
          </button>
        </nav>
      </main>
    </div>
  );
}
