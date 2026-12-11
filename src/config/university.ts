export const universityConfig = {
  // Serial length is an assumption. Update here if the university changes it.
  pattern: /^[A-Z]{2}\d{3}\d{3}$/,
  example: "EN121385",
  facultyCodes: {
    EN: "Engineering",
  },
  normalise(input: string): string {
    return input.trim().toUpperCase().replace(/[\s-]+/g, "");
  },
} as const;

export type FacultyCode = keyof typeof universityConfig.facultyCodes;
