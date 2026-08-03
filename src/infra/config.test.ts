import { describe, expect, it } from "vitest";
import { readConfig } from "./config.ts";

describe("readConfig", () => {
  it("treats the blank keys left by cp .env.example .env as absent", () => {
    const config = readConfig({
      PEXELS_API_KEY: "",
      BACKGROUND_DIR: "",
      ELEVENLABS_API_KEY: "",
      ELEVENLABS_VOICE_ID: "",
    });

    expect(config.pexelsApiKey).toBeNull();
    expect(config.backgroundDirectory).toBeNull();
    expect(config.speech.elevenLabsApiKey).toBeNull();
  });

  it("treats whitespace as absent too", () => {
    expect(readConfig({ PEXELS_API_KEY: "   " }).pexelsApiKey).toBeNull();
  });

  it("keeps a real key and trims it", () => {
    expect(readConfig({ PEXELS_API_KEY: " abc123 " }).pexelsApiKey).toBe(
      "abc123",
    );
  });

  it("falls back to edge when no provider is set", () => {
    expect(readConfig({}).speech.provider).toBe("edge");
  });

  it("reads the render concurrency as a number", () => {
    expect(readConfig({ RENDER_CONCURRENCY: "4" }).renderConcurrency).toBe(4);
  });
});
