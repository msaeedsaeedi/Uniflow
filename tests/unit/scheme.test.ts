import { describe, expect, it } from "vitest";
import { parseScheme, schemeMarker } from "@/lib/scheme";

describe("parseScheme", () => {
  it("keeps a known scheme", () => {
    expect(parseScheme("light")).toBe("light");
    expect(parseScheme("dark")).toBe("dark");
    expect(parseScheme("system")).toBe("system");
  });
  it("falls back to system for anything else", () => {
    expect(parseScheme(undefined)).toBe("system");
    expect(parseScheme("")).toBe("system");
    expect(parseScheme("Dark")).toBe("system");
    expect(parseScheme("dark; path=/")).toBe("system");
    expect(parseScheme(1)).toBe("system");
  });
});

describe("schemeMarker", () => {
  it("marks only a forced scheme", () => {
    expect(schemeMarker("system")).toBeUndefined();
    expect(schemeMarker("light")).toBe("light");
    expect(schemeMarker("dark")).toBe("dark");
  });
});
