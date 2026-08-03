type SizeBreakpoint = {
  readonly upToCharacters: number;
  readonly fontSize: number;
};

const VERSE_SIZE_BREAKPOINTS: readonly SizeBreakpoint[] = [
  { upToCharacters: 90, fontSize: 78 },
  { upToCharacters: 150, fontSize: 66 },
  { upToCharacters: 220, fontSize: 56 },
  { upToCharacters: 320, fontSize: 48 },
];

const SMALLEST_VERSE_FONT_SIZE = 42;

export const verseFontSize = (text: string): number =>
  VERSE_SIZE_BREAKPOINTS.find(
    (breakpoint) => text.length <= breakpoint.upToCharacters,
  )?.fontSize ?? SMALLEST_VERSE_FONT_SIZE;
