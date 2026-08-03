export const pickBySeed = <TItem>(
  items: readonly TItem[],
  seed: number,
): TItem => {
  const [first] = items;

  if (first === undefined) {
    throw new Error("pickBySeed got an empty list.");
  }

  const index = Math.abs(Math.trunc(seed)) % items.length;
  return items[index] ?? first;
};

export const hashToSeed = (value: string): number => {
  const FNV_OFFSET_BASIS = 2166136261;
  const FNV_PRIME = 16777619;

  return Array.from(value).reduce((hash, character) => {
    const mixed = hash ^ character.charCodeAt(0);
    return Math.imul(mixed, FNV_PRIME) >>> 0;
  }, FNV_OFFSET_BASIS);
};
