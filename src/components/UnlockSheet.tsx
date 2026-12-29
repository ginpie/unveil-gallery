import { pageLabel, UNLOCK_COST, type Muse, type MuseId } from "../domain/muses";
import { Artwork } from "./Artwork";
import { KeyIcon, LockIcon } from "./Icons";
import { Sheet } from "./Sheet";

interface UnlockSheetProps {
  muse: Muse;
  keys: number;
  onClose: () => void;
  onUnlock: (id: MuseId) => void;
}

export function UnlockSheet({ muse, keys, onClose, onUnlock }: UnlockSheetProps) {
  const canUnlock = keys >= UNLOCK_COST;
  return (
    <Sheet
      title={muse.name}
      eyebrow={`第 ${pageLabel(muse.order)} 页 · ${muse.role}`}
      onClose={onClose}
      className="unlock-sheet"
    >
      <div className="unlock-layout">
        <div className="unlock-portrait" style={{ "--accent": muse.accent } as React.CSSProperties}>
          <Artwork muse={muse} layer={0} className="unlock-art" />
          <span className="unlock-veil" aria-hidden="true" />
          <span className="unlock-serials" aria-hidden="true">
            No. {pageLabel(muse.order)}
          </span>
          <span className="unlock-lock" aria-hidden="true">
            <LockIcon size={22} />
          </span>
        </div>
        <div className="unlock-copy">
          <p className="unlock-tagline">“{muse.tagline}”</p>
          <p className="unlock-bio">{muse.bio}</p>
          <div className="unlock-cost">
            <span className="unlock-cost-label">
              <KeyIcon size={18} />
              <span>
                开启这一页
                <small>同时收下她的落款与三句页边话</small>
              </span>
            </span>
            <span className="unlock-price">
              <b>{UNLOCK_COST}</b> 枚羽钥
            </span>
          </div>
          <p className="unlock-balance">
            你已有 <b>{keys}</b> 枚羽钥
          </p>
          <button
            type="button"
            className="btn btn-coral btn-wide"
            disabled={!canUnlock}
            onClick={() => onUnlock(muse.id)}
            data-autofocus={canUnlock ? "" : undefined}
          >
            {canUnlock ? `用 ${UNLOCK_COST} 枚羽钥开启` : "羽钥还不够"}
          </button>
          {!canUnlock ? (
            <p className="unlock-help">
              擦完任意一页，就会得到一枚羽钥。也可以先回到画册，翻开那两页免费的画。
            </p>
          ) : (
            <button type="button" className="text-link unlock-back" onClick={onClose}>
              先不打开，回到画册
            </button>
          )}
        </div>
      </div>
    </Sheet>
  );
}
