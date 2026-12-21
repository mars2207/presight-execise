import { describe, expect, it } from "vitest";
import { parseFilters, toggleInList } from "@/features/users/hooks/urlState";

describe("parseFilters", () => {
  it("defaults to empty text, no filters, first_name asc", () => {
    const result = parseFilters(new URLSearchParams());
    expect(result).toEqual({ q: "", nationalities: [], hobbies: [], sort: "first_name", order: "asc" });
  });

  it("reads q, repeated nationality/hobby keys, sort, and order", () => {
    const params = new URLSearchParams(
      "q=ann&nationality=US&nationality=FR&hobby=Chess&sort=age&order=desc"
    );
    expect(parseFilters(params)).toEqual({
      q: "ann",
      nationalities: ["US", "FR"],
      hobbies: ["Chess"],
      sort: "age",
      order: "desc",
    });
  });

  it("drops duplicate nationality/hobby values from a hand-edited URL", () => {
    const params = new URLSearchParams("nationality=US&nationality=US&hobby=Chess&hobby=Chess&hobby=Golf");
    const result = parseFilters(params);
    expect(result.nationalities).toEqual(["US"]);
    expect(result.hobbies).toEqual(["Chess", "Golf"]);
  });

  it("falls back to defaults for an invalid sort field", () => {
    const params = new URLSearchParams("sort=ssn");
    expect(parseFilters(params).sort).toBe("first_name");
  });

  it("falls back to asc for anything other than desc", () => {
    expect(parseFilters(new URLSearchParams("order=up")).order).toBe("asc");
    expect(parseFilters(new URLSearchParams("order=desc")).order).toBe("desc");
  });

  it("round-trips through a URLSearchParams string (reload/share restores the same view)", () => {
    const original = "q=ann&nationality=US&nationality=FR&hobby=Chess&hobby=Golf&sort=last_name&order=desc";
    const parsed = parseFilters(new URLSearchParams(original));
    const rebuilt = new URLSearchParams();
    if (parsed.q) rebuilt.set("q", parsed.q);
    for (const n of parsed.nationalities) rebuilt.append("nationality", n);
    for (const h of parsed.hobbies) rebuilt.append("hobby", h);
    rebuilt.set("sort", parsed.sort);
    rebuilt.set("order", parsed.order);
    expect(parseFilters(rebuilt)).toEqual(parsed);
  });
});

describe("toggleInList", () => {
  it("adds a value that isn't present", () => {
    expect(toggleInList(["US"], "FR")).toEqual(["US", "FR"]);
  });

  it("removes a value that is present", () => {
    expect(toggleInList(["US", "FR"], "US")).toEqual(["FR"]);
  });

  it("does not mutate the input array", () => {
    const input = ["US"];
    toggleInList(input, "FR");
    expect(input).toEqual(["US"]);
  });
});
