import { describe, expect, test } from "bun:test";
import { normalizeInstagramUsername } from "@/lib/schemas/input";

describe("Instagram username normalization", () => {
  test.each([
    ["socialia.demo", "socialia.demo"],
    ["@socialia_demo", "socialia_demo"],
    ["https://www.instagram.com/Socialia.Demo/", "socialia.demo"],
    ["my.instagram.community", "my.instagram.community"],
    ["instagram.com/socialia.demo", "socialia.demo"],
    ["www.instagram.com/socialia.demo/", "socialia.demo"],
    ["https://instagram.com/socialia.demo", "socialia.demo"],
    ["https://www.instagram.com/socialia.demo/?igsh=harmless", "socialia.demo"],
    [
      "https://www.instagram.com/socialia.demo/?ref=share%2Fprofile",
      "socialia.demo",
    ],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeInstagramUsername(input)).toBe(expected);
  });

  test.each([
    "",
    null,
    "..",
    "https://example.com/socialia",
    "instagram.com/p/ABC123",
    "instagram.com/reel/ABC123",
    "instagram.com/stories/socialia/123",
    "instagram.com/explore/",
    "https://user:pass@instagram.com/socialia",
    "https://instagram.com:8443/socialia",
    "https://instagram.com/socialia%2Freel",
    "not a username",
  ])("rejects %s", (input) => {
    expect(() => normalizeInstagramUsername(input)).toThrow();
  });
});
