export const UNIVERSITY_ID_MIN_LENGTH = 3;
export const UNIVERSITY_ID_MAX_LENGTH = 20;

const ALPHANUMERIC_ID_REGEX = /^[A-Z0-9]+$/;

/**
 * Cleans and normalises a university ID for validation, storage, and lookup.
 * Trims surrounding whitespace, removes all spaces and hyphens, and converts to uppercase.
 */
export function normalizeUniversityId(input: string): string {
  return input.trim().replace(/[\s-]+/g, "").toUpperCase();
}

export function validateUniversityId(rawInput: string):
  | { ok: true; value: string }
  | { ok: false; message: string } {
  // Reject oversized strings immediately before regex evaluation.
  if (rawInput.length > 256) {
    return {
      ok: false,
      message: `University ID must be between ${UNIVERSITY_ID_MIN_LENGTH} and ${UNIVERSITY_ID_MAX_LENGTH} characters.`,
    };
  }

  const normalised = normalizeUniversityId(rawInput);

  if (normalised.length === 0) {
    return {
      ok: false,
      message: "Enter your university ID.",
    };
  }

  if (!ALPHANUMERIC_ID_REGEX.test(normalised)) {
    return {
      ok: false,
      message: "University ID can only contain letters and numbers.",
    };
  }

  if (
    normalised.length < UNIVERSITY_ID_MIN_LENGTH ||
    normalised.length > UNIVERSITY_ID_MAX_LENGTH
  ) {
    return {
      ok: false,
      message: `University ID must be between ${UNIVERSITY_ID_MIN_LENGTH} and ${UNIVERSITY_ID_MAX_LENGTH} characters.`,
    };
  }

  return { ok: true, value: normalised };
}
