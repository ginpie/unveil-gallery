import { MUSES, pageLabel, type Muse } from "../domain/muses";
import { signatureCount, type Progress } from "../domain/progress";
import { LockIcon } from "./Icons";
import { Sheet } from "./Sheet";
import { SignatureStamp } from "./SignatureStamp";

interface SignatureSheetProps {
  progress: Progress;
  onClose: () => void;
}

const ORDINALS = ["一", "二", "三"] as const;

function SignatureEntry({ muse, progress }: { muse: Muse; progress: Progress }) {
  const page = progress.pages[muse.id];
  const signed = Boolean(progress.signatures[muse.id]);
  const available = signed ? 3 : (page?.layersCleared ?? 0);
  const remaining = Math.max(0, 3 - available);
  return (
    <article
      className={`signature-entry${signed ? " is-signed" : " is-pending"}`}
      style={{ "--accent": muse.accent, "--glow": muse.glow } as React.CSSProperties}
    >
      <header className="entry-head">
        <div className="entry-who">
          <p>
            第 {pageLabel(muse.order)} 页 · {muse.role}
          </p>
          <h3>{muse.name}</h3>
        </div>
        {signed ? (
          <SignatureStamp muse={muse} tone="ink" className="entry-autograph" />
        ) : (
          <span className="entry-wait">待落款</span>
        )}
      </header>
      <ol className="entry-whispers">
        {muse.whispers.slice(0, available).map((line, index) => (
          <li key={line}>
            <span className="whisper-ordinal" aria-hidden="true">
              {ORDINALS[index]}
            </span>
            <p>{line}</p>
          </li>
        ))}
      </ol>
      {!signed ? (
        <p className="entry-hint">
          再擦开 {remaining} 层薄纱，她就会把名字留给你。
        </p>
      ) : null}
    </article>
  );
}

export function SignatureSheet({ progress, onClose }: SignatureSheetProps) {
  const collected = signatureCount(progress);
  const touched = MUSES.filter(
    (muse) => progress.signatures[muse.id] || (progress.pages[muse.id]?.layersCleared ?? 0) > 0,
  );
  const untouched = MUSES.filter((muse) => !touched.includes(muse));

  return (
    <Sheet
      title="落款簿"
      eyebrow={`已得 ${collected} / ${MUSES.length} 篇落款`}
      onClose={onClose}
      className="signature-sheet"
    >
      {touched.length === 0 ? (
        <div className="book-empty">
          <span className="book-empty-mark" aria-hidden="true">
            落款
          </span>
          <h3>落款簿还空着</h3>
          <p>
            翻开任意一页，擦开三层薄纱。
            <br />
            她会把名字，还有没说完的话，留在这一页。
          </p>
        </div>
      ) : (
        <div className="signature-entries">
          {touched.map((muse) => (
            <SignatureEntry key={muse.id} muse={muse} progress={progress} />
          ))}
        </div>
      )}

      {untouched.length > 0 ? (
        <section className="pending-pages" aria-label="尚未翻开的画页">
          <h3>尚未翻开的画页</h3>
          <ul>
            {untouched.map((muse) => (
              <li key={muse.id}>
                <span className="pending-no">第 {pageLabel(muse.order)} 页</span>
                <span className="pending-name">{muse.name}</span>
                <span className="pending-role">{muse.role}</span>
                <LockIcon size={13} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Sheet>
  );
}
