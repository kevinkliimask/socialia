import { expect, test } from "bun:test";
import { formatCount } from "@/lib/format-count";

test("abbreviates profile counts starting at ten thousand", () => {
  expect(formatCount(9_999)).toBe("9,999");
  expect(formatCount(10_000)).toBe("10K");
  expect(formatCount(128_400)).toBe("128.4K");
});
