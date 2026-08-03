const SUPPORTED_EXTENSIONS: readonly string[] = [
  ".mp4",
  ".mov",
  ".webm",
  ".mkv",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
];

const isSupported = (fileName: string): boolean => {
  const lowered = fileName.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((extension) => lowered.endsWith(extension));
};

export const selectBackgroundFiles = (
  fileNames: readonly string[],
): readonly string[] =>
  fileNames
    .filter(isSupported)
    .toSorted((left, right) => left.localeCompare(right));
