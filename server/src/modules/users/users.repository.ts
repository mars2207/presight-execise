import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { getDb } from "../../db/connection.js";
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
 * queries. `includeNationality` / `includeHobby` let facet queries omit their
 * own dimension (so, e.g., the hobby counts reflect text + nationality
 * filters but not the hobby selection itself — standard faceted-search
 * behavior).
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

function getHobbiesForUsers(db: DatabaseSync, userIds: number[]): Map<number, string[]> {
  const map = new Map<number, string[]>();
  if (userIds.length === 0) return map;

  const placeholders = userIds.map(() => "?").join(", ");
  const rows = db
    .prepare(
      `SELECT uh.user_id AS userId, h.name AS name
       FROM user_hobbies uh
       JOIN hobbies h ON h.id = uh.hobby_id
       WHERE uh.user_id IN (${placeholders})
       ORDER BY h.name COLLATE NOCASE ASC`
    )
    .all(...userIds) as unknown as { userId: number; name: string }[];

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

  const totalRow = db.prepare(`SELECT COUNT(*) AS count FROM users u ${clause}`).get(...params) as unknown as {
    count: number;
  };

  const orderColumn = SORT_COLUMN[sort];
  const direction = order === "desc" ? "DESC" : "ASC";
  const offset = (page - 1) * limit;

  const rows = db
    .prepare(
      `SELECT u.id, u.first_name, u.last_name, u.age, u.nationality
       FROM users u
       ${clause}
       ORDER BY ${orderColumn} ${direction}, u.id ASC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as unknown as UserRow[];

  const hobbiesByUser = getHobbiesForUsers(
    db,
    rows.map((row) => row.id)
  );

  return {
    rows: rows.map((row) => ({ ...row, hobbies: hobbiesByUser.get(row.id) ?? [] })),
    total: totalRow.count,
  };
}

export function getHobbyFacets(
  filters: Omit<UserFilters, "hobbies">,
  db: DatabaseSync = getDb()
): FacetValue[] {
  const { clause, params } = buildWhereClause(
    { q: filters.q, nationalities: filters.nationalities, hobbies: [] },
    { includeNationality: true, includeHobby: false }
  );

  return db
    .prepare(
      `SELECT h.name AS value, COUNT(*) AS count
       FROM user_hobbies uh
       JOIN hobbies h ON h.id = uh.hobby_id
       JOIN users u ON u.id = uh.user_id
       ${clause}
       GROUP BY h.name
       ORDER BY count DESC, value COLLATE NOCASE ASC
       LIMIT 20`
    )
    .all(...params) as unknown as FacetValue[];
}

export function getNationalityFacets(
  filters: Omit<UserFilters, "nationalities">,
  db: DatabaseSync = getDb()
): FacetValue[] {
  const { clause, params } = buildWhereClause(
    { q: filters.q, nationalities: [], hobbies: filters.hobbies },
    { includeNationality: false, includeHobby: true }
  );

  return db
    .prepare(
      `SELECT u.nationality AS value, COUNT(*) AS count
       FROM users u
       ${clause}
       GROUP BY u.nationality
       ORDER BY count DESC, value COLLATE NOCASE ASC
       LIMIT 20`
    )
    .all(...params) as unknown as FacetValue[];
}
