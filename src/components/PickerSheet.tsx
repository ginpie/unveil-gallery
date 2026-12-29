import { MUSES, type MuseId } from "../domain/muses";
import type { Progress } from "../domain/progress";
import { KeyIcon } from "./Icons";
import { MuseTile } from "./MuseTile";
import { Sheet } from "./Sheet";

interface PickerSheetProps {
  progress: Progress;
  onClose: () => void;
  onOpenMuse: (id: MuseId) => void;
  onLockedMuse: (id: MuseId) => void;
}

export function PickerSheet({ progress, onClose, onOpenMuse, onLockedMuse }: PickerSheetProps) {
  return (
    <Sheet
      title="今晚，翻开哪一页？"
      eyebrow={`馆藏 · ${MUSES.length} 位画中人`}
      onClose={onClose}
      className="picker-sheet"
    >
      <div className="picker-grid">
        {MUSES.map((muse) => {
          const unlocked = progress.unlocked.includes(muse.id);
          return (
            <MuseTile
              key={muse.id}
              muse={muse}
              unlocked={unlocked}
              signed={Boolean(progress.signatures[muse.id])}
              compact
              onClick={() => (unlocked ? onOpenMuse(muse.id) : onLockedMuse(muse.id))}
            />
          );
        })}
      </div>
      <p className="sheet-note">
        <KeyIcon size={15} />
        擦完一页，可得她的一篇落款与一枚羽钥；羽钥能开启任意一扇尚未打开的门。
      </p>
    </Sheet>
  );
}
