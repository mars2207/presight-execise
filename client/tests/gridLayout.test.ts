import { describe, expect, it } from "vitest";
import {
  computeColumnCount,
  computeRowCount,
  isLoaderRow,
  itemIndicesForRow,
} from "@/features/users/components/gridLayout";

describe("computeColumnCount", () => {
  it("is 1 below the sm breakpoint", () => {
    expect(computeColumnCount(375)).toBe(1);
    expect(computeColumnCount(639)).toBe(1);
  });

  it("is 2 between sm and lg", () => {
    expect(computeColumnCount(640)).toBe(2);
    expect(computeColumnCount(1023)).toBe(2);
  });

  it("is 3 at and above lg", () => {
    expect(computeColumnCount(1024)).toBe(3);
    expect(computeColumnCount(1920)).toBe(3);
  });
});

describe("computeRowCount", () => {
  it("divides items evenly across columns, rounding up", () => {
    expect(computeRowCount(10, 3, false)).toBe(4); // 3,3,3,1
    expect(computeRowCount(9, 3, false)).toBe(3);
  });

  it("adds one sentinel row when a next page exists", () => {
    expect(computeRowCount(9, 3, true)).toBe(4);
  });

  it("handles zero items", () => {
    expect(computeRowCount(0, 3, false)).toBe(0);
    expect(computeRowCount(0, 3, true)).toBe(1);
  });
});

describe("isLoaderRow", () => {
  it("is false for a row fully within the item count", () => {
    expect(isLoaderRow(2, 9, 3)).toBe(false); // row 2 = items 6,7,8 (last real row)
  });

  it("is true for the trailing sentinel row", () => {
    expect(isLoaderRow(3, 9, 3)).toBe(true); // row 3 = items 9,10,11 -> out of range
  });
});

describe("itemIndicesForRow", () => {
  it("returns a full row of indices", () => {
    expect(itemIndicesForRow(1, 10, 3)).toEqual([3, 4, 5]);
  });

  it("returns a partial row at the end of the list", () => {
    expect(itemIndicesForRow(3, 10, 3)).toEqual([9]);
  });

  it("returns an empty array past the end of the list", () => {
    expect(itemIndicesForRow(4, 10, 3)).toEqual([]);
  });
});
