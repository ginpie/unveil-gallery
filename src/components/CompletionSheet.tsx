import { MUSES, pageLabel, type Muse } from "../domain/muses";
import { milestoneTitle } from "../domain/progress";
import { ChevronRightIcon, KeyIcon } from "./Icons";
import { Sheet } from "./Sheet";
import { SignatureStamp } from "./SignatureStamp";

interface CompletionSheetProps {
  muse: Muse;
  isNew: boolean;
  keyAwarded: boolean;
  signatureCount: number;
  onClose: () => void;
  onReplay: () => void;
  onOpenSignatures: () => void;
}

/**
 * The reward for lifting the last veil: her brush-written autograph, the last
 * of three margin notes, and a little key for the next door.
 */
export function CompletionSheet({
  muse,
  isNew,
  keyAwarded,
  signatureCount,
  onClose,
  onReplay,
  onOpenSignatures,
}: CompletionSheetProps) {
  const completeBook = signatureCount >= MUSES.length;
  const title = milestoneTitle(signatureCount, isNew);
  return (
    <Sheet
      title="落款"
      eyebrow={`第 ${pageLabel(muse.order)} 页 · ${muse.name} · ${muse.role}`}
      onClose={onClose}
      className="completion-sheet"
    >
      <article
        className="completion-paper"
        style={{ "--accent": muse.accent, "--glow": muse.glow } as React.CSSProperties}
      >
        <span className="completion-ornament completion-ornament--top" aria-hidden="true" />
        <p className="completion-kicker">{isNew ? "落款簿里，多了新的一笔" : "这一页，你又读了一遍"}</p>
        <h3 className="completion-title">{title}</h3>
        <div className="completion-sign">
          <SignatureStamp muse={muse} tone="ink" className="completion-stamp" />
          <span className="completion-sign-rule" aria-hidden="true" />
          <p className="completion-caption">{muse.tagline}</p>
        </div>
        <blockquote className="completion-whisper">
          <span aria-hidden="true">“</span>
          {muse.whispers[2]}
          <span aria-hidden="true">”</span>
        </blockquote>
        <p className="completion-whisper-hint">她的三句页边话，都已收进落款簿。</p>
        {completeBook && isNew ? (
          <p className="completion-finale">八篇落款已经集齐，这一册《一页惊鸿》为你合上。</p>
        ) : null}
        <div className="completion-footer">
          <span className="signature-progress">
            落款
            <span className="signature-dots" aria-hidden="true">
              {MUSES.map((item, index) => (
                <i key={item.id} className={index < signatureCount ? "is-lit" : ""} />
              ))}
            </span>
            <b>
              {signatureCount} / {MUSES.length}
            </b>
          </span>
          {keyAwarded ? (
            <span className="reward-chip">
              <KeyIcon size={14} />
              羽钥 ×1
            </span>
          ) : null}
        </div>
        <span className="completion-ornament completion-ornament--bottom" aria-hidden="true" />
      </article>

      <div className="completion-actions">
        <button type="button" className="btn btn-coral btn-wide" onClick={onClose} data-autofocus>
          {isNew ? "收进画册" : "回到画页"}
        </button>
        <button type="button" className="btn btn-outline-paper btn-wide" onClick={onReplay}>
          再擦一次
        </button>
      </div>
      <button type="button" className="text-link completion-book-link" onClick={onOpenSignatures}>
        翻看整本落款簿
        <ChevronRightIcon size={15} />
      </button>
    </Sheet>
  );
}
