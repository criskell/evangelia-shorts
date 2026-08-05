import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { revealDelayFrames } from "../../domain/motion.ts";
import type { ShortInput } from "../../domain/short.ts";
import { verseFontSize } from "../../domain/typography.ts";
import { SAFE_AREA } from "../../domain/video.ts";
import { COLORS, FONTS, VERSE_FONT_SCALE } from "../theme.ts";

const WORD_DURATION_IN_FRAMES = 26;
const WORD_STRIDE_IN_FRAMES = 2.5;
const REVEAL_WINDOW_IN_FRAMES = 72;
const WORD_TRAVEL_IN_PIXELS = 22;
const WORD_BLUR_IN_PIXELS = 9;
const WORD_SPACING_RATIO = 0.28;
const SIGNATURE_GAP_IN_FRAMES = 8;
const RECEDE_DURATION_IN_FRAMES = 26;
const RECEDE_OPACITY = 0.4;
const RECEDE_SCALE = 0.95;
const REFERENCE_FONT_SIZE = 30;
const REFERENCE_LETTER_SPACING = 5;
const RULE_WIDTH_IN_PIXELS = 76;

type VerseCardProps = {
  readonly verse: ShortInput["verse"];
  readonly recedeAtFrame: number;
};

type RevealedWordProps = {
  readonly text: string;
  readonly delay: number;
  readonly spacing: number;
};

const splitWords = (text: string): readonly string[] =>
  text.trim().split(/\s+/).filter(Boolean);

const quoted = (words: readonly string[]): readonly string[] =>
  words.map((word, index) => {
    const opened = index === 0 ? `“${word}` : word;
    return index === words.length - 1 ? `${opened}”` : opened;
  });

const RevealedWord: React.FC<RevealedWordProps> = ({
  text,
  delay,
  spacing,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({
    frame,
    fps,
    delay,
    durationInFrames: WORD_DURATION_IN_FRAMES,
    config: { damping: 200 },
  });
  const blur = (1 - progress) * WORD_BLUR_IN_PIXELS;

  return (
    <span
      style={{
        display: "inline-block",
        opacity: progress,
        transform: `translateY(${(1 - progress) * WORD_TRAVEL_IN_PIXELS}px)`,
        ...(blur > 0.05 ? { filter: `blur(${blur}px)` } : {}),
        marginRight: spacing,
      }}
    >
      {text}
    </span>
  );
};

/**
 * The verse types itself in word by word, then steps back once the reflection
 * takes over the bottom of the frame.
 */
export const VerseCard: React.FC<VerseCardProps> = ({
  verse,
  recedeAtFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = quoted(splitWords(verse.text));
  const fontSize = verseFontSize(verse.text) * VERSE_FONT_SCALE;
  const wordSpacing = fontSize * WORD_SPACING_RATIO;
  const window = {
    count: words.length,
    windowFrames: REVEAL_WINDOW_IN_FRAMES,
    strideFrames: WORD_STRIDE_IN_FRAMES,
  };
  const signatureDelay =
    revealDelayFrames(words.length - 1, window) + SIGNATURE_GAP_IN_FRAMES;

  const signature = spring({
    frame,
    fps,
    delay: signatureDelay,
    durationInFrames: WORD_DURATION_IN_FRAMES,
    config: { damping: 200 },
  });

  const recede = interpolate(
    frame,
    [recedeAtFrame, recedeAtFrame + RECEDE_DURATION_IN_FRAMES],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const opacity = interpolate(recede, [0, 1], [1, RECEDE_OPACITY]);
  const scale = interpolate(recede, [0, 1], [1, RECEDE_SCALE]);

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
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: "center top",
      }}
    >
      <p
        style={{
          margin: 0,
          fontFamily: FONTS.verse,
          fontSize,
          fontWeight: 600,
          lineHeight: 1.26,
          textAlign: "center",
          color: COLORS.text,
          textShadow: COLORS.textShadow,
        }}
      >
        {words.map((word, index) => (
          <RevealedWord
            key={`${index}-${word}`}
            text={word}
            delay={revealDelayFrames(index, window)}
            spacing={index === words.length - 1 ? 0 : wordSpacing}
          />
        ))}
      </p>

      <div
        style={{
          width: RULE_WIDTH_IN_PIXELS * signature,
          height: 2,
          backgroundColor: COLORS.reference,
          opacity: signature,
        }}
      />

      <span
        style={{
          fontFamily: FONTS.reference,
          fontSize: REFERENCE_FONT_SIZE,
          fontWeight: 600,
          letterSpacing: REFERENCE_LETTER_SPACING,
          textTransform: "uppercase",
          color: COLORS.reference,
          textShadow: COLORS.textShadow,
          opacity: signature,
          transform: `translateY(${(1 - signature) * 10}px)`,
        }}
      >
        {verse.reference}
      </span>
    </div>
  );
};
