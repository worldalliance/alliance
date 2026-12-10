import { formatSize, replacementFilesError } from "./mediaRules";

it.each([
  [0, "0 B"],
  [1023, "1023 B"],
  [2048, "2.0 KB"],
  [5 * 1024 * 1024, "5.0 MB"],
  [1.5 * 1024 * 1024 * 1024, "1.50 GB"],
])("shows %i bytes as %s", (bytes, shown) => {
  expect(formatSize(bytes)).toBe(shown);
});

const files = (names: string[]) => names.map((name) => new File(["x"], name));

it("asks for files when none are chosen", () => {
  expect(replacementFilesError([])).toBe(
    "Choose the playlist and its segment files",
  );
});

it("asks for playlist.m3u8 when only other files are chosen", () => {
  expect(
    replacementFilesError(files(["output.m3u8", "segment_000.ts"])),
  ).toContain("Include playlist.m3u8");
});

it("accepts a playlist with its segments", () => {
  expect(
    replacementFilesError(files(["playlist.m3u8", "segment_000.ts"])),
  ).toBeNull();
});
