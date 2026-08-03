import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { ShortInput } from "../../domain/short.ts";
import { verseFontSize } from "../../domain/typography.ts";
import { SAFE_AREA } from "../../domain/video.ts";
import { COLORS, FONTS } from "../theme.ts";

const ENTRANCE_DURATION_IN_FRAMES = 30;
const ENTRANCE_TRAVEL_IN_PIXELS = 36;
const REFERENCE_FONT_SIZE = 30;
const REFERENCE_LETTER_SPACING = 5;
const RULE_WIDTH_IN_PIXELS = 76;

type VerseCardProps = {
  readonly verse: ShortInput["verse"];
};

export const VerseCard: React.FC<VerseCardProps> = ({ verse }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entrance = spring({
    frame,
    fps,
    durationInFrames: ENTRANCE_DURATION_IN_FRAMES,
    config: { damping: 200 },
  });
  const translateY = interpolate(
    entrance,
    [0, 1],
    [ENTRANCE_TRAVEL_IN_PIXELS, 0],
  );

  return (
    <div
      style={{
        position: "absolute",
        top: SAFE_AREA.top,
        left: SAFE_AREA.horizontal,
        right: SAFE_AREA.horizontal,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 34,
        opacity: entrance,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <p
        style={{
          margin: 0,
          fontFamily: FONTS.verse,
          fontSize: verseFontSize(verse.text),
          fontWeight: 500,
          lineHeight: 1.32,
          textAlign: "center",
          color: COLORS.text,
          textShadow: COLORS.textShadow,
        }}
      >
        {`“${verse.text}”`}
      </p>

      <div
        style={{
          width: RULE_WIDTH_IN_PIXELS,
          height: 2,
          backgroundColor: COLORS.reference,
        }}
      />

      <span
        style={{
          fontFamily: FONTS.caption,
          fontSize: REFERENCE_FONT_SIZE,
          fontWeight: 600,
          letterSpacing: REFERENCE_LETTER_SPACING,
          textTransform: "uppercase",
          color: COLORS.reference,
          textShadow: COLORS.textShadow,
        }}
      >
        {verse.reference}
      </span>
    </div>
  );
};
