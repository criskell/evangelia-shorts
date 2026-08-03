import { interpolate, useCurrentFrame } from "remotion";
import type { CaptionChunk } from "../../domain/caption.ts";
import { activeWordIndex, visibleChunkAt } from "../../domain/caption.ts";
import { SAFE_AREA, framesToMs } from "../../domain/video.ts";
import { COLORS, FONTS } from "../theme.ts";

const CAPTION_FONT_SIZE = 64;
const LAST_CHUNK_HOLD_MS = 900;
const FADE_IN_DURATION_MS = 140;
const ACTIVE_WORD_SCALE = 1.06;

const WORD_GAP = "12px 26px";

type KaraokeCaptionsProps = {
  readonly captions: readonly CaptionChunk[];
};

const wordStyle = (isActive: boolean): React.CSSProperties => ({
  color: isActive ? COLORS.activeWord : COLORS.text,
  transform: `scale(${isActive ? ACTIVE_WORD_SCALE : 1})`,
  display: "inline-block",
  transition: "none",
});

export const KaraokeCaptions: React.FC<KaraokeCaptionsProps> = ({
  captions,
}) => {
  const atMs = framesToMs(useCurrentFrame());
  const chunk = visibleChunkAt(captions, atMs, LAST_CHUNK_HOLD_MS);

  if (chunk === null) {
    return null;
  }

  const highlighted = activeWordIndex(chunk, atMs);
  const opacity = interpolate(
    atMs - chunk.startMs,
    [0, FADE_IN_DURATION_MS],
    [0, 1],
    { extrapolateRight: "clamp" },
  );

  return (
    <div
      style={{
        position: "absolute",
        bottom: SAFE_AREA.bottom,
        left: SAFE_AREA.horizontal,
        right: SAFE_AREA.horizontal,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: WORD_GAP,
        fontFamily: FONTS.caption,
        fontSize: CAPTION_FONT_SIZE,
        fontWeight: 800,
        lineHeight: 1.24,
        textAlign: "center",
        textShadow: COLORS.textShadow,
        opacity,
      }}
    >
      {chunk.words.map((word, index) => (
        <span
          key={`${word.startMs}-${word.text}`}
          style={wordStyle(index === highlighted)}
        >
          {word.text}
        </span>
      ))}
    </div>
  );
};
