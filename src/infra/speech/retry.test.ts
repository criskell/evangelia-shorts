import { describe, expect, it } from "vitest";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import { withRetry } from "./retry.ts";
import type { SpeechTake } from "./synthesizer.ts";

const request = { text: "paz", outputPath: "/tmp/paz.mp3" };
const take: SpeechTake = { words: [] };

const scripted = (outcomes: readonly Result<SpeechTake>[]) => {
  let calls = 0;

  return {
    calls: () => calls,
    synthesize: async () => {
      const outcome = outcomes[calls] ?? fail("sem roteiro");
      calls += 1;
      return outcome;
    },
  };
};

describe("withRetry", () => {
  it("returns the first success without retrying", async () => {
    const stub = scripted([succeed(take)]);

    const outcome = await withRetry(stub.synthesize, 3)(request);

    expect(outcome.ok).toBe(true);
    expect(stub.calls()).toBe(1);
  });

  it("recovers from a dropped stream on a later attempt", async () => {
    const stub = scripted([fail("stream closed"), succeed(take)]);

    const outcome = await withRetry(stub.synthesize, 3)(request);

    expect(outcome.ok).toBe(true);
    expect(stub.calls()).toBe(2);
  });

  it("gives up after the last attempt and keeps the final error", async () => {
    const stub = scripted([
      fail("primeira"),
      fail("segunda"),
      fail("terceira"),
    ]);

    const outcome = await withRetry(stub.synthesize, 3)(request);

    expect(outcome).toEqual(fail("terceira"));
    expect(stub.calls()).toBe(3);
  });
});
