import { describe, expect, it } from "vitest";
import { usersQuerySchema } from "../src/modules/users/users.schema.js";

describe("usersQuerySchema", () => {
  it("normalizes a single repeated-key occurrence to a one-element array", () => {
    const result = usersQuerySchema.parse({ hobby: "Chess" });
    expect(result.hobby).toEqual(["Chess"]);
  });

  it("normalizes multiple repeated-key occurrences (Express query parsing) to an array", () => {
    const result = usersQuerySchema.parse({ hobby: ["Chess", "Golf"], nationality: ["US", "FR"] });
    expect(result.hobby).toEqual(["Chess", "Golf"]);
    expect(result.nationality).toEqual(["US", "FR"]);
  });

  it("drops duplicate filter values so a repeated hobby doesn't match no one", () => {
    const result = usersQuerySchema.parse({ hobby: ["Chess", "Chess", "Golf"], nationality: ["US", "US"] });
    expect(result.hobby).toEqual(["Chess", "Golf"]);
    expect(result.nationality).toEqual(["US"]);
  });

  it("treats a missing filter as an empty array, not undefined", () => {
    const result = usersQuerySchema.parse({});
    expect(result.hobby).toEqual([]);
    expect(result.nationality).toEqual([]);
  });

  it("treats an empty q as no filter", () => {
    const result = usersQuerySchema.parse({ q: "" });
    expect(result.q).toBeUndefined();
  });

  it("applies defaults for sort, order, page, and limit", () => {
    const result = usersQuerySchema.parse({});
    expect(result.sort).toBe("first_name");
    expect(result.order).toBe("asc");
    expect(result.page).toBe(1);
    expect(result.limit).toBe(30);
  });

  it("rejects a limit above the max of 100", () => {
    expect(() => usersQuerySchema.parse({ limit: "101" })).toThrow();
  });

  it("rejects an unknown sort field", () => {
    expect(() => usersQuerySchema.parse({ sort: "ssn" })).toThrow();
  });
});
