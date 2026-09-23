import fs from "node:fs";
import { env } from "../config/env.js";
import { closeDb, getDb } from "../db/connection.js";
import { HOBBIES } from "./hobbies.js";
import { generateUsers } from "./generate.js";

/**
 * Recreates the SQLite database from scratch with deterministic seed data.
 * Run via `npm run seed -w server` (or `npm run seed` from the repo root).
 */
function main(): void {
  console.log(`Seeding ${env.SEED_USER_COUNT} users into ${env.dbPath} (seed="${env.SEED_RANDOM_SEED}")`);

  // Start from a clean file so reseeding is deterministic and idempotent.
  for (const suffix of ["", "-wal", "-shm"]) {
    const file = `${env.dbPath}${suffix}`;
    if (fs.existsSync(file)) fs.rmSync(file);
  }

  const db = getDb();
  const start = Date.now();

  const insertHobby = db.prepare("INSERT INTO hobbies (name) VALUES (?)");
  const hobbyIdByName = new Map<string, number>();

  const insertUser = db.prepare(
    "INSERT INTO users (first_name, last_name, age, nationality) VALUES (?, ?, ?, ?)"
  );
  const insertUserHobby = db.prepare("INSERT INTO user_hobbies (user_id, hobby_id) VALUES (?, ?)");

  db.exec("BEGIN");
  try {
    for (const name of HOBBIES) {
      const result = insertHobby.run(name);
      hobbyIdByName.set(name, Number(result.lastInsertRowid));
    }

    const users = generateUsers(env.SEED_USER_COUNT, env.SEED_RANDOM_SEED);
    for (const user of users) {
      const result = insertUser.run(user.firstName, user.lastName, user.age, user.nationality);
      const userId = Number(result.lastInsertRowid);

      for (const hobbyName of user.hobbies) {
        const hobbyId = hobbyIdByName.get(hobbyName);
        if (hobbyId !== undefined) insertUserHobby.run(userId, hobbyId);
      }
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  const userCount = db.prepare("SELECT COUNT(*) AS count FROM users").get() as unknown as { count: number };
  const hobbyLinkCount = db.prepare("SELECT COUNT(*) AS count FROM user_hobbies").get() as unknown as {
    count: number;
  };

  console.log(
    `Seeded ${userCount.count} users, ${HOBBIES.length} hobbies, ${hobbyLinkCount.count} user-hobby links in ${
      Date.now() - start
    }ms`
  );

  closeDb();
}

main();
