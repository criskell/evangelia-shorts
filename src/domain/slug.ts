const DIACRITICS_PATTERN = /[̀-ͯ]/g;
const NON_ALPHANUMERIC_PATTERN = /[^a-z0-9]+/g;
const SURROUNDING_DASHES_PATTERN = /^-+|-+$/g;

export const slugify = (value: string): string =>
  value
    .normalize("NFD")
    .replace(DIACRITICS_PATTERN, "")
    .toLowerCase()
    .replace(NON_ALPHANUMERIC_PATTERN, "-")
    .replace(SURROUNDING_DASHES_PATTERN, "");
