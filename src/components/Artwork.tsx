import { artLayers } from "../domain/muses";
import type { Muse } from "../domain/muses";

interface ArtworkProps {
  muse: Muse;
  layer?: 0 | 1 | 2 | 3;
  alt?: string;
  className?: string;
  eager?: boolean;
}

/**
 * A local original painting. Layer 1 (the wash) is the public "cover" version;
 * the richer final study is held back for the third veil.
 */
export function Artwork({ muse, layer = 1, alt = "", className = "", eager = false }: ArtworkProps) {
  return (
    <img
      className={className}
      src={artLayers(muse.id)[layer]}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
    />
  );
}

export function ArtworkPlaceholder({ muse, className = "" }: { muse: Muse; className?: string }) {
  return (
    <div
      className={`art-placeholder ${className}`}
      style={{
        background: `radial-gradient(120% 90% at 50% 28%, ${muse.glow}55, transparent 65%), linear-gradient(160deg, #1e4240, #0b2021 70%)`,
      }}
      aria-hidden="true"
    />
  );
}
