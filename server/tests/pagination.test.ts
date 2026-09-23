import { describe, expect, it } from "vitest";
import { computeHasMore } from "../src/lib/pagination.js";

describe("computeHasMore", () => {
  it("is true when more rows exist beyond the current page", () => {
    expect(computeHasMore(1, 30, 100)).toBe(true);
  });

  it("is false on the exact last page (total is a multiple of limit)", () => {
    expect(computeHasMore(2, 30, 60)).toBe(false);
  });

  it("is false when the page extends past a non-multiple total", () => {
    expect(computeHasMore(3, 30, 65)).toBe(false); // page*limit = 90 >= 65
  });

  it("is false for an empty result set", () => {
    expect(computeHasMore(1, 30, 0)).toBe(false);
  });
});
