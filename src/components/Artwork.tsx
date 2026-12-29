import { useEffect, useState } from "react";
import { artLayers } from "../config/art";
import type { Muse } from "../domain/muses";
import { PictureIcon } from "./Icons";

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
  const src = artLayers(muse.id)[layer];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <ArtworkPlaceholder muse={muse} className={className} alt={alt} />;
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

export function ArtworkPlaceholder({
  muse,
  className = "",
  alt = "",
}: {
  muse: Muse;
  className?: string;
  alt?: string;
}) {
  return (
    <div
      className={`art-placeholder ${className}`}
      style={{
        background: `radial-gradient(120% 90% at 50% 28%, ${muse.glow}55, transparent 65%), linear-gradient(160deg, #1e4240, #0b2021 70%)`,
      }}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      data-art-placeholder="true"
    >
      <PictureIcon className="art-placeholder-icon" />
    </div>
  );
}
