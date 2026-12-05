import { describe, expect, it } from "vitest";
import { isSupportedNoteFile } from "./notes";

describe("notes library file types", () => {
  it("accepts supported note formats regardless of extension casing", () => {
    for (const name of ["lecture.PDF", "essay.docx", "chapter.txt", "notes.md", "diagram.png", "photo.jpg", "image.webp"]) {
      expect(isSupportedNoteFile({ name })).toBe(true);
    }
  });

  it("rejects unsupported file types", () => {
    for (const name of ["program.exe", "archive.zip", "no-extension"]) {
      expect(isSupportedNoteFile({ name })).toBe(false);
    }
  });
});
