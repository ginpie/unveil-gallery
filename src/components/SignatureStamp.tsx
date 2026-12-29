import type { CSSProperties } from "react";
import type { Muse } from "../domain/muses";
import { pageLabel } from "../domain/muses";

interface SignatureStampProps {
  muse: Muse;
  tone?: "light" | "ink";
  showSeal?: boolean;
  className?: string;
}

/**
 * A brush-written autograph and a small name seal. On the finished artwork it
 * sits like an artist's signature in the lower corner; on paper it becomes the
 * centrepiece of the reward card.
 */
export function SignatureStamp({ muse, tone = "light", showSeal = true, className = "" }: SignatureStampProps) {
  return (
    <span
      className={`signature-stamp signature-stamp--${tone} ${className}`}
      style={{ "--accent": muse.accent, "--glow": muse.glow } as CSSProperties}
      aria-label={`${muse.name}的落款`}
    >
      <span className="signature-ink" aria-hidden="true">
        {muse.signature}
      </span>
      {showSeal ? (
        <span className="signature-seal" aria-hidden="true">
          <b>{muse.name.slice(0, 1)}</b>
          <i>{pageLabel(muse.order)}</i>
        </span>
      ) : null}
    </span>
  );
}
