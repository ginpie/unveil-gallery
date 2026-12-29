import { useState } from "react";
import type { WipeMode } from "../domain/progress";
import { Sheet } from "./Sheet";

interface SettingsSheetProps {
  mode: WipeMode;
  muted: boolean;
  onClose: () => void;
  onToggleSound: () => void;
  onModeChange: (mode: WipeMode) => void;
  onResetAll: () => void;
}

const MODE_COPY: Record<WipeMode, string> = {
  tear: "撕开：不规则的纸边，纸屑与星屑会顺着手指落下。",
  scratch: "轻擦：圆润的擦痕，像指腹拂过一层起雾的玻璃。",
};

export function SettingsSheet({
  mode,
  muted,
  onClose,
  onToggleSound,
  onModeChange,
  onResetAll,
}: SettingsSheetProps) {
  const [confirming, setConfirming] = useState(false);

  return (
    <Sheet title="擦法与设置" eyebrow="把这一册调成你喜欢的样子" onClose={onClose} className="settings-sheet">
      <div className="setting-block">
        <div className="setting-copy">
          <h3>声音</h3>
          <p>深夜画廊的环境音、擦纸的沙沙声，以及落款时的轻响。</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={!muted}
          aria-label="声音"
          className={`switch${!muted ? " is-on" : ""}`}
          onClick={onToggleSound}
        >
          <span />
        </button>
      </div>

      <fieldset className="setting-block setting-fieldset">
        <legend>擦开方式</legend>
        <div className="mode-picker" role="group" aria-label="擦开方式">
          <button
            type="button"
            className={mode === "tear" ? "is-active" : ""}
            aria-pressed={mode === "tear"}
            onClick={() => onModeChange("tear")}
          >
            <span className="mode-swatch mode-swatch--tear" aria-hidden="true" />
            <span>
              <b>撕开</b>
              <small>不规则的纸边</small>
            </span>
          </button>
          <button
            type="button"
            className={mode === "scratch" ? "is-active" : ""}
            aria-pressed={mode === "scratch"}
            onClick={() => onModeChange("scratch")}
          >
            <span className="mode-swatch mode-swatch--scratch" aria-hidden="true" />
            <span>
              <b>轻擦</b>
              <small>圆润的擦痕</small>
            </span>
          </button>
        </div>
        <p className="setting-note">{MODE_COPY[mode]}</p>
      </fieldset>

      <div className="setting-block setting-reset">
        <div className="setting-copy">
          <h3>重新开始</h3>
          <p>清空全部落款、已开启的画页和羽钥，回到只有两页免费画的模样。</p>
        </div>
        {!confirming ? (
          <button type="button" className="btn btn-quiet-danger" onClick={() => setConfirming(true)}>
            清空进度
          </button>
        ) : null}
        {confirming ? (
          <div className="reset-confirm" role="alert">
            <p>确定要清空全部进度吗？这一步无法撤销。</p>
            <div>
              <button type="button" className="btn btn-danger btn-small" onClick={onResetAll}>
                确认清空
              </button>
              <button type="button" className="btn btn-ghost btn-small" onClick={() => setConfirming(false)}>
                取消
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <p className="sheet-note settings-note">进度只保存在这台设备的浏览器里，不会上传到任何服务器。</p>
    </Sheet>
  );
}
