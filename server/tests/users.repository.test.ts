import type { DatabaseSync } from "node:sqlite";
import { beforeAll, describe, expect, it } from "vitest";
import {
  findUsers,
  getHobbyFacets,
  getNationalityFacets,
  getSelectedHobbyCounts,
  getSelectedNationalityCounts,
} from "../src/modules/users/users.repository.js";
import { createTestDb, type FixtureUser } from "./testDb.js";

// A small, hand-crafted dataset (not the random seed data) so every expected
// result can be reasoned about explicitly.
//   id  name              age  nat  hobbies
//   1   Alice Smith        30  US   Chess, Golf
//   2   Alice Jones        25  US   Chess
//   3   Bob Smith          30  FR   Chess, Golf, Tennis
//   4   Carol Ann          40  FR   (none)
//   5   Dave Ann           40  FR   Golf
//   6   100% Match         22  DE   Chess
//   7   Under_score Test   22  US   (none)
//   8   Eve Golf           50  DE   Chess, Golf, Tennis
const FIXTURES: FixtureUser[] = [
  { firstName: "Alice", lastName: "Smith", age: 30, nationality: "US", hobbies: ["Chess", "Golf"] },
  { firstName: "Alice", lastName: "Jones", age: 25, nationality: "US", hobbies: ["Chess"] },
  { firstName: "Bob", lastName: "Smith", age: 30, nationality: "FR", hobbies: ["Chess", "Golf", "Tennis"] },
  { firstName: "Carol", lastName: "Ann", age: 40, nationality: "FR", hobbies: [] },
  { firstName: "Dave", lastName: "Ann", age: 40, nationality: "FR", hobbies: ["Golf"] },
  { firstName: "100%", lastName: "Match", age: 22, nationality: "DE", hobbies: ["Chess"] },
  { firstName: "Under_score", lastName: "Test", age: 22, nationality: "US", hobbies: [] },
  { firstName: "Eve", lastName: "Golf", age: 50, nationality: "DE", hobbies: ["Chess", "Golf", "Tennis"] },
];

let db: DatabaseSync;

beforeAll(() => {
  db = createTestDb(FIXTURES);
});

function names(rows: { first_name: string }[]): string[] {
  return rows.map((r) => r.first_name);
}

describe("text filter", () => {
  it("matches first_name", () => {
    const { rows, total } = findUsers({ q: "Alice", nationalities: [], hobbies: [] }, "first_name", "asc", 1, 50, db);
    expect(total).toBe(2);
    expect(names(rows)).toEqual(["Alice", "Alice"]);
  });

  it("matches last_name", () => {
    const { total } = findUsers({ q: "Smith", nationalities: [], hobbies: [] }, "first_name", "asc", 1, 50, db);
    expect(total).toBe(2);
  });

  it("matches the combined full name", () => {
    const { rows, total } = findUsers(
      { q: "Bob Smith", nationalities: [], hobbies: [] },
      "first_name",
      "asc",
      1,
      50,
      db
    );
    expect(total).toBe(1);
    expect(rows[0]?.last_name).toBe("Smith");
  });

  it("escapes literal % so it isn't treated as a SQL LIKE wildcard", () => {
    const { rows, total } = findUsers({ q: "100%", nationalities: [], hobbies: [] }, "first_name", "asc", 1, 50, db);
    expect(total).toBe(1);
    expect(rows[0]?.first_name).toBe("100%");
  });

  it("escapes literal _ so it isn't treated as a SQL LIKE wildcard", () => {
    const { rows, total } = findUsers(
      { q: "Under_score", nationalities: [], hobbies: [] },
      "first_name",
      "asc",
      1,
      50,
      db
    );
    expect(total).toBe(1);
    expect(rows[0]?.first_name).toBe("Under_score");
  });

  it("is case-insensitive", () => {
    const { total } = findUsers({ q: "alice", nationalities: [], hobbies: [] }, "first_name", "asc", 1, 50, db);
    expect(total).toBe(2);
  });
});

describe("hobby filter (AND semantics)", () => {
  it("matches only users who have every selected hobby", () => {
    const { rows, total } = findUsers(
      { q: undefined, nationalities: [], hobbies: ["Chess", "Golf"] },
      "first_name",
      "asc",
      1,
      50,
      db
    );
    // Alice Smith(1), Bob Smith(3), Eve Golf(8) have both; Alice Jones(2, Chess only)
    // and Dave Ann(5, Golf only) must be excluded.
    expect(total).toBe(3);
    expect(rows.every((r) => r.hobbies.includes("Chess") && r.hobbies.includes("Golf"))).toBe(true);
  });
});

describe("nationality filter (OR semantics)", () => {
  it("matches users from any selected nationality", () => {
    const { total, rows } = findUsers(
      { q: undefined, nationalities: ["US", "DE"], hobbies: [] },
      "first_name",
      "asc",
      1,
      50,
      db
    );
    expect(total).toBe(5); // 3 US + 2 DE
    expect(rows.every((r) => r.nationality === "US" || r.nationality === "DE")).toBe(true);
  });
});

describe("combined filters apply together", () => {
  it("applies nationality AND hobby AND text together", () => {
    const { rows, total } = findUsers(
      { q: undefined, nationalities: ["FR"], hobbies: ["Golf"] },
      "first_name",
      "asc",
      1,
      50,
      db
    );
    // FR users: Bob Smith, Carol Ann, Dave Ann. Of those, only Bob and Dave have Golf.
    expect(total).toBe(2);
    expect(names(rows).sort()).toEqual(["Bob", "Dave"]);
  });
});

describe("sorting", () => {
  it("breaks ties deterministically by id, ascending, regardless of sort direction", () => {
    const asc = findUsers({ q: undefined, nationalities: [], hobbies: [] }, "age", "asc", 1, 50, db);
    // ages: 22,22,25,30,30,40,40,50 -> tie groups (22: ids 6,7) (30: ids 1,3) (40: ids 4,5)
    expect(asc.rows.map((r) => `${r.age}`)).toEqual(["22", "22", "25", "30", "30", "40", "40", "50"]);
    expect(asc.rows.slice(0, 2).map((r) => r.first_name)).toEqual(["100%", "Under_score"]); // ids 6 then 7

    const desc = findUsers({ q: undefined, nationalities: [], hobbies: [] }, "age", "desc", 1, 50, db);
    expect(desc.rows.map((r) => `${r.age}`)).toEqual(["50", "40", "40", "30", "30", "25", "22", "22"]);
    // within the 40-tie, id 4 (Carol) still sorts before id 5 (Dave) even though the
    // overall order is descending — tie-break is always ascending by id.
    expect(desc.rows.slice(1, 3).map((r) => r.first_name)).toEqual(["Carol", "Dave"]);
  });
});

describe("pagination", () => {
  it("walks every page with no duplicate or missing users", () => {
    const seen = new Set<number>();
    let page = 1;
    const limit = 3;
    let total = Number.POSITIVE_INFINITY;
    while (seen.size < total) {
      const result = findUsers({ q: undefined, nationalities: [], hobbies: [] }, "first_name", "asc", page, limit, db);
      total = result.total;
      for (const row of result.rows) seen.add(row.id);
      page += 1;
      if (page > 100) throw new Error("pagination did not terminate");
    }
    expect(seen.size).toBe(8);
  });
});

describe("facet counts", () => {
  it("hobby facet reflects text + nationality filters", () => {
    // FR users: Bob Smith [Chess,Golf,Tennis], Carol Ann [], Dave Ann [Golf]
    const facets = getHobbyFacets({ q: undefined, nationalities: ["FR"], hobbies: [] }, db);
    expect(facets).toEqual([
      { value: "Golf", count: 2 },
      { value: "Chess", count: 1 },
      { value: "Tennis", count: 1 },
    ]);
  });

  it("hobby facet counts only users matching the current hobby selection (AND narrowing)", () => {
    // Users with Golf: Alice Smith [Chess,Golf], Bob Smith [Chess,Golf,Tennis],
    // Dave Ann [Golf], Eve Golf [Chess,Golf,Tennis]
    const facets = getHobbyFacets({ q: undefined, nationalities: [], hobbies: ["Golf"] }, db);
    expect(facets).toEqual([
      { value: "Golf", count: 4 },
      { value: "Chess", count: 3 },
      { value: "Tennis", count: 2 },
    ]);
  });

  it("hobby facet matches the user list total for each selected hobby", () => {
    const filters = { q: undefined, nationalities: ["FR"], hobbies: ["Chess", "Golf"] };
    const { total } = findUsers(filters, "first_name", "asc", 1, 50, db);
    const facets = getHobbyFacets(filters, db);
    // Only Bob Smith (FR) has both Chess and Golf.
    expect(total).toBe(1);
    expect(facets).toEqual([
      { value: "Chess", count: 1 },
      { value: "Golf", count: 1 },
      { value: "Tennis", count: 1 },
    ]);
  });

  it("hobby facet is empty when the selection matches no users", () => {
    // No US user has Tennis.
    expect(getHobbyFacets({ q: undefined, nationalities: ["US"], hobbies: ["Tennis"] }, db)).toEqual([]);
  });

  it("nationality facet reflects text + hobby filters but ignores the nationality selection itself", () => {
    // Users with Chess: Alice Smith(US), Alice Jones(US), Bob Smith(FR), 100% Match(DE), Eve Golf(DE)
    const facets = getNationalityFacets({ q: undefined, hobbies: ["Chess"] }, db);
    expect(facets).toEqual([
      { value: "DE", count: 2 },
      { value: "US", count: 2 },
      { value: "FR", count: 1 },
    ]);
  });

  it("still applies the text filter to facet counts", () => {
    const facets = getNationalityFacets({ q: "Ann", hobbies: [] }, db);
    // Only Carol Ann and Dave Ann match "Ann", both FR.
    expect(facets).toEqual([{ value: "FR", count: 2 }]);
  });
});

describe("selected value counts", () => {
  it("returns nothing when nothing is selected", () => {
    const filters = { q: undefined, nationalities: [], hobbies: [] };
    expect(getSelectedHobbyCounts(filters, db)).toEqual([]);
    expect(getSelectedNationalityCounts(filters, db)).toEqual([]);
  });

  it("counts selected hobbies over the full current result set", () => {
    // Chess AND Golf, from FR or US: Alice Smith (US), Bob Smith (FR)
    const filters = { q: undefined, nationalities: ["FR", "US"], hobbies: ["Chess", "Golf"] };
    expect(getSelectedHobbyCounts(filters, db)).toEqual([
      { value: "Chess", count: 2 },
      { value: "Golf", count: 2 },
    ]);
  });

  it("reports 0 for a selected hobby no remaining user has", () => {
    // No US user has Tennis.
    const filters = { q: undefined, nationalities: ["US"], hobbies: ["Tennis"] };
    expect(getSelectedHobbyCounts(filters, db)).toEqual([{ value: "Tennis", count: 0 }]);
  });

  it("counts selected nationalities ignoring the nationality selection, in selection order, with zeros", () => {
    // Chess AND Golf (any nationality): Alice Smith (US), Bob Smith (FR), Eve Golf (DE)
    const filters = { q: undefined, nationalities: ["FR", "JP", "US"], hobbies: ["Chess", "Golf"] };
    expect(getSelectedNationalityCounts(filters, db)).toEqual([
      { value: "FR", count: 1 },
      { value: "JP", count: 0 },
      { value: "US", count: 1 },
    ]);
  });

  it("agrees with the top-20 facet counts for values that appear in both", () => {
    const filters = { q: undefined, nationalities: ["FR"], hobbies: ["Golf"] };
    const top = new Map(getHobbyFacets(filters, db).map((f) => [f.value, f.count]));
    for (const { value, count } of getSelectedHobbyCounts(filters, db)) {
      expect(top.get(value)).toBe(count);
    }
  });
});
