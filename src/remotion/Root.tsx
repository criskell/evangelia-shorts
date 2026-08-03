import { Composition } from "remotion";
import type { ShortInput } from "../domain/short.ts";
import { shortInputSchema, timelineFor } from "../domain/short.ts";
import { VIDEO_FORMAT } from "../domain/video.ts";
import { VerseShort } from "./VerseShort.tsx";
import previewProps from "./preview-props.json";

export const SHORT_COMPOSITION_ID = "VerseShort";

export const RemotionRoot: React.FC = () => (
  <Composition
    id={SHORT_COMPOSITION_ID}
    component={VerseShort}
    schema={shortInputSchema}
    defaultProps={previewProps as ShortInput}
    width={VIDEO_FORMAT.width}
    height={VIDEO_FORMAT.height}
    fps={VIDEO_FORMAT.fps}
    calculateMetadata={({ props }) => ({
      durationInFrames: timelineFor(props).totalFrames,
    })}
  />
);
