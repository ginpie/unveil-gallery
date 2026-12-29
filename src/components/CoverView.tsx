import { MUSES, pageLabel, type Muse, type MuseId } from "../domain/muses";
import { signatureCount, type Progress } from "../domain/progress";
import { Artwork } from "./Artwork";
import {
  BookIcon,
  ChevronRightIcon,
  GearIcon,
  GridIcon,
  KeyIcon,
  PlayIcon,
  SoundOffIcon,
  SoundOnIcon,
  SparkIcon,
} from "./Icons";
import { MuseTile } from "./MuseTile";

interface CoverViewProps {
  progress: Progress;
  onOpenMuse: (id: MuseId) => void;
  onLockedMuse: (id: MuseId) => void;
  onOpenSheet: (sheet: "picker" | "signatures" | "settings") => void;
  onToggleSound: () => void;
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span className="brand-ring" />
      <span className="brand-glyph">鸿</span>
    </span>
  );
}

function FeaturedCard({
  muse,
  side,
  onOpen,
}: {
  muse: Muse;
  side: "left" | "right";
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className={`proof proof--${side}`}
      style={{ "--accent": muse.accent, "--glow": muse.glow } as React.CSSProperties}
      onClick={onOpen}
      aria-label={`翻开第 ${muse.order} 页，${muse.name}，${muse.role}`}
    >
      <span className="proof-tape" aria-hidden="true" />
      <span className="proof-photo">
        <Artwork muse={muse} layer={1} eager className="proof-art" />
        <span className="proof-shade" aria-hidden="true" />
        <span className="proof-no">{pageLabel(muse.order)}</span>
        <span className="proof-free">免费入页</span>
      </span>
      <span className="proof-label">
        <span className="proof-copy">
          <span className="proof-name">{muse.name}</span>
          <span className="proof-role">
            <span className="proof-role-latin">{muse.latin} · </span>
            {muse.role}
          </span>
        </span>
        <span className="proof-enter" aria-hidden="true">
          <PlayIcon size={12} />
          入页
        </span>
      </span>
    </button>
  );
}

/**
 * The cover is laid out like an after-hours exhibition catalogue: a large
 * editorial title, two freshly taped proofs in an arched niche, then the full
 * contact sheet of every muse.
 */
export function CoverView({
  progress,
  onOpenMuse,
  onLockedMuse,
  onOpenSheet,
  onToggleSound,
}: CoverViewProps) {
  const signatures = signatureCount(progress);
  const unlockedCount = progress.unlocked.length;
  const [firstProof, secondProof] = MUSES as [Muse, Muse, ...Muse[]];

  return (
    <div className="cover">
      <header className="cover-top">
        <div className="brand" aria-label="一页惊鸿 · 午夜画册">
          <BrandMark />
          <span className="brand-copy">
            <span className="brand-name">一页惊鸿</span>
            <span className="brand-sub">ATELIER UNVEIL</span>
          </span>
        </div>
        <div className="top-actions">
          <span className="key-chip" title="每擦完一页，可得 1 枚羽钥">
            <KeyIcon size={16} />
            <b>{progress.keys}</b>
            <span className="key-chip-word">羽钥</span>
          </span>
          <button
            type="button"
            className="icon-btn"
            aria-label={`落款簿，已收集 ${signatures} 篇`}
            onClick={() => onOpenSheet("signatures")}
          >
            <BookIcon size={19} />
            {signatures > 0 ? <span className="icon-badge">{signatures}</span> : null}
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

      <main className="cover-main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-kicker">
              <span className="kicker-line" aria-hidden="true" />
              午夜画册
              <SparkIcon size={11} />
            </p>
            <h1 className="hero-title" id="hero-title">
              一页惊鸿
            </h1>
            <p className="hero-lede">
              擦开三层薄纱，遇见画中人。
              <br />
              今夜，想先翻开哪一页？
            </p>
            <div className="hero-cta">
              <button type="button" className="btn btn-coral" onClick={() => onOpenMuse("suhe")}>
                <PlayIcon size={14} />
                翻开第一页
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onOpenSheet("picker")}>
                <GridIcon size={16} />
                全部馆藏
              </button>
            </div>
            <p className="hero-meta">
              <span>
                <b>{signatures}</b> / {MUSES.length} 篇落款
              </span>
              <span className="meta-divider" aria-hidden="true" />
              <span>8 幅画 · 24 层薄纱</span>
            </p>
          </div>

          <div className="hero-wall">
            <div className="hero-arch" aria-hidden="true">
              <span className="arch-orbit" />
              <span className="arch-star arch-star--one">
                <SparkIcon size={17} />
              </span>
              <span className="arch-star arch-star--two">
                <SparkIcon size={9} />
              </span>
              <span className="arch-fan" />
            </div>
            <div className="hero-proofs">
              <FeaturedCard muse={firstProof} side="left" onOpen={() => onOpenMuse(firstProof.id)} />
              <FeaturedCard muse={secondProof} side="right" onOpen={() => onOpenMuse(secondProof.id)} />
            </div>
            <p className="hero-wall-caption">
              <span className="caption-line" aria-hidden="true" />
              今夜展出
              <span className="caption-line" aria-hidden="true" />
            </p>
          </div>
        </section>

        <section className="collection" aria-labelledby="collection-title">
          <div className="collection-head">
            <div>
              <h2 id="collection-title">馆藏</h2>
              <p>八位画中人，八扇等你推开的门</p>
            </div>
            <button
              type="button"
              className="text-link collection-link"
              onClick={() => onOpenSheet("signatures")}
            >
              落款簿
              <span className="link-count">
                {signatures} / {MUSES.length}
              </span>
              <ChevronRightIcon size={15} />
            </button>
          </div>
          <div className="muse-grid">
            {MUSES.map((muse) => {
              const unlocked = progress.unlocked.includes(muse.id);
              return (
                <MuseTile
                  key={muse.id}
                  muse={muse}
                  unlocked={unlocked}
                  signed={Boolean(progress.signatures[muse.id])}
                  onClick={() => (unlocked ? onOpenMuse(muse.id) : onLockedMuse(muse.id))}
                />
              );
            })}
          </div>
          <p className="collection-note">
            <KeyIcon size={15} />
            擦完一页，会得到她的一枚落款与一把羽钥。羽钥可以开启任意一扇尚未打开的门。
            <span className="note-count">
              已开启 {unlockedCount} / {MUSES.length}
            </span>
          </p>
        </section>
      </main>

      <footer className="cover-footer">
        <p className="footer-motto">擦开它，然后留下你的名字。</p>
        <div className="footer-links">
          <button type="button" className="text-link" onClick={() => onOpenSheet("settings")}>
            <GearIcon size={14} />
            擦法与设置
          </button>
          <span>人物与故事均为虚构</span>
          <span>原创画作 · 全年龄向</span>
        </div>
      </footer>
    </div>
  );
}
