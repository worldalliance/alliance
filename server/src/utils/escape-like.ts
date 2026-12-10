/** `text` as a literal inside a LIKE or ILIKE pattern. */
export const escapeLike = (text: string): string =>
  text.replace(/[\\%_]/g, "\\$&");
