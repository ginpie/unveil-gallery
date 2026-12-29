import type { Muse } from "../domain/muses";
import { pageLabel } from "../domain/muses";
import { Artwork } from "./Artwork";
import { CheckIcon, LockIcon } from "./Icons";

interface MuseTileProps {
  muse: Muse;
  unlocked: boolean;
  signed: boolean;
  onClick: () => void;
  compact?: boolean;
}

/** One square of the contact sheet. Locked pages still show a muted wash. */
export function MuseTile({ muse, unlocked, signed, onClick, compact = false }: MuseTileProps) {
  const stateLabel = !unlocked ? "尚未开启" : signed ? "已得落款" : "可擦开";
  return (
    <button
      type="button"
      className={`muse-tile${unlocked ? " is-open" : " is-locked"}${signed ? " is-done" : ""}${
        compact ? " is-compact" : ""
      }`}
      style={{ "--accent": muse.accent, "--glow": muse.glow } as React.CSSProperties}
      onClick={onClick}
      aria-label={`${pageLabel(muse.order)} ${muse.name}，${muse.role}，${stateLabel}`}
    >
      <span className="tile-frame">
        <Artwork muse={muse} layer={1} className="tile-art" />
        <span className="tile-veil" aria-hidden="true" />
        <span className="tile-no">{pageLabel(muse.order)}</span>
        <span className="tile-status" aria-hidden="true">
          {!unlocked ? (
            <LockIcon size={13} />
          ) : signed ? (
            <CheckIcon size={14} />
          ) : (
            <span className="tile-ready-dot" />
          )}
        </span>
        {signed ? <span className="tile-signed">已落款</span> : null}
      </span>
      <span className="tile-copy">
        <span className="tile-name">{muse.name}</span>
        <span className="tile-role">{muse.role}</span>
      </span>
    </button>
  );
}
