import { describe, expect, it } from "vitest";
import { isRemoteArtUrl, resolveArtLayers } from "./art";

describe("Muse artwork URL configuration", () => {
  it("resolves the four layers in sketch → wash → gilt → final order", () => {
    const layers = resolveArtLayers({
      sketch: "https://cdn.example.com/muse-sketch.webp",
      wash: "https://cdn.example.com/muse-wash.webp",
      gilt: "https://cdn.example.com/muse-gilt.webp",
      final: "https://cdn.example.com/muse-final.webp",
    });
    expect(layers).toEqual([
      "https://cdn.example.com/muse-sketch.webp",
      "https://cdn.example.com/muse-wash.webp",
      "https://cdn.example.com/muse-gilt.webp",
      "https://cdn.example.com/muse-final.webp",
    ]);
  });

  it("trims accidental whitespace and keeps blanks empty", () => {
    const layers = resolveArtLayers({
      sketch: "  https://cdn.example.com/a.webp  ",
      wash: "   ",
      gilt: "",
      final: "\n./art/a-final.webp\t",
    });
    expect(layers).toEqual(["https://cdn.example.com/a.webp", "", "", "./art/a-final.webp"]);
  });

  it("recognises remote http(s) URLs but not local paths", () => {
    expect(isRemoteArtUrl("https://cdn.example.com/a.webp")).toBe(true);
    expect(isRemoteArtUrl("  http://cdn.example.com/a.webp ")).toBe(true);
    expect(isRemoteArtUrl("./art/a.webp")).toBe(false);
    expect(isRemoteArtUrl("/art/a.webp")).toBe(false);
    expect(isRemoteArtUrl("")).toBe(false);
  });
});
