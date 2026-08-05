import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { CaptionChunk } from "../../domain/caption.ts";
import { activeWordIndex, visibleChunkAt } from "../../domain/caption.ts";
import { SAFE_AREA, framesToMs, msToFrames } from "../../domain/video.ts";
import { COLORS, FONTS } from "../theme.ts";

const CAPTION_FONT_SIZE = 64;
const LAST_CHUNK_HOLD_MS = 900;
const CHUNK_ENTRANCE_MS = 220;
const CHUNK_TRAVEL_IN_PIXELS = 26;
const CHUNK_BLUR_IN_PIXELS = 7;
const POP_DURATION_IN_FRAMES = 14;
const ACTIVE_WORD_SCALE = 1.1;
const UPCOMING_WORD_OPACITY = 0.42;
const SPOKEN_WORD_OPACITY = 0.82;

const WORD_GAP = "12px 26px";

type KaraokeCaptionsProps = {
  readonly captions: readonly CaptionChunk[];
};

type CaptionWordProps = {
  readonly text: string;
  readonly state: "upcoming" | "active" | "spoken";
  readonly elapsedMs: number;
};

const opacityFor = (state: CaptionWordProps["state"]): number =>
  state === "upcoming"
    ? UPCOMING_WORD_OPACITY
    : state === "spoken"
      ? SPOKEN_WORD_OPACITY
      : 1;

/** Each word lands on its own beat: it pops, glows, then settles back. */
const CaptionWord: React.FC<CaptionWordProps> = ({
  text,
  state,
  elapsedMs,
}) => {
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: msToFrames(elapsedMs),
    fps,
    durationInFrames: POP_DURATION_IN_FRAMES,
    config: { damping: 12, mass: 0.5 },
  });
  const scale =
    state === "active" ? interpolate(pop, [0, 1], [1, ACTIVE_WORD_SCALE]) : 1;

  return (
    <span
      style={{
        display: "inline-block",
        color: state === "active" ? COLORS.activeWord : COLORS.text,
        opacity: opacityFor(state),
        transform: `scale(${scale})`,
        textShadow: state === "active" ? COLORS.activeGlow : COLORS.textShadow,
      }}
    >
      {text}
    </span>
  );
};

export const KaraokeCaptions: React.FC<KaraokeCaptionsProps> = ({
  captions,
}) => {
  const atMs = framesToMs(useCurrentFrame());
  const chunk = visibleChunkAt(captions, atMs, LAST_CHUNK_HOLD_MS);

  if (chunk === null) {
    return null;
  }

  const highlighted = activeWordIndex(chunk, atMs);
  const entrance = interpolate(
    atMs - chunk.startMs,
    [0, CHUNK_ENTRANCE_MS],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const blur = (1 - entrance) * CHUNK_BLUR_IN_PIXELS;

  return (
    <div
      key={chunk.startMs}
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
        opacity: entrance,
        transform: `translateY(${(1 - entrance) * CHUNK_TRAVEL_IN_PIXELS}px)`,
        ...(blur > 0.05 ? { filter: `blur(${blur}px)` } : {}),
      }}
    >
      {chunk.words.map((word, index) => (
        <CaptionWord
          key={`${word.startMs}-${word.text}`}
          text={word.text}
          state={
            index === highlighted
              ? "active"
              : index < highlighted
                ? "spoken"
                : "upcoming"
          }
          elapsedMs={atMs - word.startMs}
        />
      ))}
    </div>
  );
};
