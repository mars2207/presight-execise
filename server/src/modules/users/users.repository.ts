import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { getDb } from "../../db/connection.js";
import { log } from "../../lib/logger.js";
import type { SortField } from "./users.schema.js";
import type { FacetValue, UserFilters, UserRow, UserRowWithHobbies } from "./users.types.js";

const SORT_COLUMN: Record<SortField, string> = {
  first_name: "u.first_name COLLATE NOCASE",
  last_name: "u.last_name COLLATE NOCASE",
  age: "u.age",
  nationality: "u.nationality COLLATE NOCASE",
};

/** Escapes SQLite LIKE wildcards in user-supplied text so `%`/`_` are matched literally. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

interface WhereOptions {
  includeNationality: boolean;
  includeHobby: boolean;
}

/**
 * Builds the shared WHERE clause used by both the user listing and the facet
 * queries. `includeNationality` / `includeHobby` let a facet query omit a
 * dimension: the nationality facet omits its own (OR) selection so picking
 * one country doesn't hide the others; the hobby facet includes everything,
 * since AND-narrowing counts are what a hobby checkbox actually does.
 */
function buildWhereClause(
  filters: UserFilters,
  options: WhereOptions
): { clause: string; params: SQLInputValue[] } {
  const conditions: string[] = [];
  const params: SQLInputValue[] = [];

  if (filters.q) {
    const pattern = `%${escapeLike(filters.q)}%`;
    conditions.push(
      "(u.first_name LIKE ? ESCAPE '\\' OR u.last_name LIKE ? ESCAPE '\\' OR (u.first_name || ' ' || u.last_name) LIKE ? ESCAPE '\\')"
    );
    params.push(pattern, pattern, pattern);
  }

  if (options.includeNationality && filters.nationalities.length > 0) {
    const placeholders = filters.nationalities.map(() => "?").join(", ");
    conditions.push(`u.nationality IN (${placeholders})`);
    params.push(...filters.nationalities);
  }

  if (options.includeHobby && filters.hobbies.length > 0) {
    // "Has all selected hobbies": match users whose hobby rows cover every
    // requested hobby name (COUNT DISTINCT == number of requested hobbies).
    const placeholders = filters.hobbies.map(() => "?").join(", ");
    conditions.push(
      `u.id IN (
        SELECT uh.user_id FROM user_hobbies uh
        JOIN hobbies h ON h.id = uh.hobby_id
        WHERE h.name IN (${placeholders})
        GROUP BY uh.user_id
        HAVING COUNT(DISTINCT uh.hobby_id) = ?
      )`
    );
    params.push(...filters.hobbies, filters.hobbies.length);
  }

  return {
    clause: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
}

/** Collapses the indentation of multi-line SQL so each logged statement fits on one line. */
function compactSql(sql: string): string {
  return sql.replace(/\s+/g, " ").trim();
}

/**
 * Runs a SELECT and logs the exact SQL, bound params, row count and duration
 * at debug level (LOG_LEVEL=debug), tagged with the current requestId.
 */
function queryAll<T>(db: DatabaseSync, sql: string, params: SQLInputValue[]): T[] {
  const start = performance.now();
  const rows = db.prepare(sql).all(...params) as unknown as T[];
  log().debug(
    { sql: compactSql(sql), params, rowCount: rows.length, durationMs: Math.round(performance.now() - start) },
    "sql executed"
  );
  return rows;
}

/** Single-row variant of `queryAll`. */
function queryGet<T>(db: DatabaseSync, sql: string, params: SQLInputValue[]): T {
  const start = performance.now();
  const row = db.prepare(sql).get(...params) as unknown as T;
  log().debug(
    { sql: compactSql(sql), params, durationMs: Math.round(performance.now() - start) },
    "sql executed"
  );
  return row;
}

/** Adds one more condition to a clause produced by `buildWhereClause`. */
function andCondition(clause: string, condition: string): string {
  return clause ? `${clause} AND ${condition}` : `WHERE ${condition}`;
}

/**
 * Returns one entry per selected value, in selection order, using 0 for
 * values the query didn't return (GROUP BY never yields empty groups).
 */
function withZeroCounts(selected: string[], rows: FacetValue[]): FacetValue[] {
  const counts = new Map(rows.map((row) => [row.value, row.count]));
  return [...new Set(selected)].map((value) => ({ value, count: counts.get(value) ?? 0 }));
}

function getHobbiesForUsers(db: DatabaseSync, userIds: number[]): Map<number, string[]> {
  const map = new Map<number, string[]>();
  if (userIds.length === 0) return map;

  const placeholders = userIds.map(() => "?").join(", ");
  const rows = queryAll<{ userId: number; name: string }>(
    db,
    `SELECT uh.user_id AS userId, h.name AS name
     FROM user_hobbies uh
     JOIN hobbies h ON h.id = uh.hobby_id
     WHERE uh.user_id IN (${placeholders})
     ORDER BY h.name COLLATE NOCASE ASC`,
    userIds
  );

  for (const row of rows) {
    const list = map.get(row.userId);
    if (list) list.push(row.name);
    else map.set(row.userId, [row.name]);
  }

  return map;
}

export function findUsers(
  filters: UserFilters,
  sort: SortField,
  order: "asc" | "desc",
  page: number,
  limit: number,
  db: DatabaseSync = getDb()
): { rows: UserRowWithHobbies[]; total: number } {
  const { clause, params } = buildWhereClause(filters, { includeNationality: true, includeHobby: true });

  const totalRow = queryGet<{ count: number }>(db, `SELECT COUNT(*) AS count FROM users u ${clause}`, params);

  const orderColumn = SORT_COLUMN[sort];
  const direction = order === "desc" ? "DESC" : "ASC";
  const offset = (page - 1) * limit;

  const rows = queryAll<UserRow>(
    db,
    `SELECT u.id, u.first_name, u.last_name, u.age, u.nationality
     FROM users u
     ${clause}
     ORDER BY ${orderColumn} ${direction}, u.id ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const hobbiesByUser = getHobbiesForUsers(
    db,
    rows.map((row) => row.id)
  );

  return {
    rows: rows.map((row) => ({ ...row, hobbies: hobbiesByUser.get(row.id) ?? [] })),
    total: totalRow.count,
  };
}

/**
 * Hobby counts are computed over the *current result set* (text +
 * nationality + hobby selection). Because hobby filtering is AND, this
 * answers "how many of the users I'm viewing also have hobby X" — i.e. what
 * the list would shrink to if X were added. Selected hobbies always count
 * as the full result total.
 */
export function getHobbyFacets(filters: UserFilters, db: DatabaseSync = getDb()): FacetValue[] {
  const { clause, params } = buildWhereClause(filters, { includeNationality: true, includeHobby: true });

  return queryAll<FacetValue>(
    db,
    `SELECT h.name AS value, COUNT(*) AS count
     FROM user_hobbies uh
     JOIN hobbies h ON h.id = uh.hobby_id
     JOIN users u ON u.id = uh.user_id
     ${clause}
     GROUP BY h.name
     ORDER BY count DESC, value COLLATE NOCASE ASC
     LIMIT 20`,
    params
  );
}

/**
 * Counts for each *selected* hobby under the same filters as
 * `getHobbyFacets`, regardless of top-20 rank and including zeros, so the
 * sidebar can show a real number for every checked box.
 */
export function getSelectedHobbyCounts(filters: UserFilters, db: DatabaseSync = getDb()): FacetValue[] {
  if (filters.hobbies.length === 0) return [];
  const { clause, params } = buildWhereClause(filters, { includeNationality: true, includeHobby: true });
  const placeholders = filters.hobbies.map(() => "?").join(", ");

  const rows = queryAll<FacetValue>(
    db,
    `SELECT h.name AS value, COUNT(*) AS count
     FROM user_hobbies uh
     JOIN hobbies h ON h.id = uh.hobby_id
     JOIN users u ON u.id = uh.user_id
     ${andCondition(clause, `h.name IN (${placeholders})`)}
     GROUP BY h.name`,
    [...params, ...filters.hobbies]
  );

  return withZeroCounts(filters.hobbies, rows);
}

/**
 * Counts for each *selected* nationality under the same filters as
 * `getNationalityFacets` (nationality selection itself ignored), regardless
 * of top-20 rank and including zeros.
 */
export function getSelectedNationalityCounts(filters: UserFilters, db: DatabaseSync = getDb()): FacetValue[] {
  if (filters.nationalities.length === 0) return [];
  const { clause, params } = buildWhereClause(
    { q: filters.q, nationalities: [], hobbies: filters.hobbies },
    { includeNationality: false, includeHobby: true }
  );
  const placeholders = filters.nationalities.map(() => "?").join(", ");

  const rows = queryAll<FacetValue>(
    db,
    `SELECT u.nationality AS value, COUNT(*) AS count
     FROM users u
     ${andCondition(clause, `u.nationality IN (${placeholders})`)}
     GROUP BY u.nationality`,
    [...params, ...filters.nationalities]
  );

  return withZeroCounts(filters.nationalities, rows);
}

export function getNationalityFacets(
  filters: Omit<UserFilters, "nationalities">,
  db: DatabaseSync = getDb()
): FacetValue[] {
  const { clause, params } = buildWhereClause(
    { q: filters.q, nationalities: [], hobbies: filters.hobbies },
    { includeNationality: false, includeHobby: true }
  );

  return queryAll<FacetValue>(
    db,
    `SELECT u.nationality AS value, COUNT(*) AS count
     FROM users u
     ${clause}
     GROUP BY u.nationality
     ORDER BY count DESC, value COLLATE NOCASE ASC
     LIMIT 20`,
    params
  );
}
