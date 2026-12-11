/** Splits `items` into pages of `size`. The last page may be shorter. */
export function pagesOf<T>(items: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let start = 0; start + size <= items.length; start += size) {
    pages.push(items.slice(start, start + size));
  }
  return pages;
}
