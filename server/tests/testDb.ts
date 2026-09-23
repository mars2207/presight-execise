import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const schema = fs.readFileSync(path.resolve(import.meta.dirname, "../src/db/schema.sql"), "utf-8");

export interface FixtureUser {
  firstName: string;
  lastName: string;
  age: number;
  nationality: string;
  hobbies: string[];
}

/** Builds a fresh in-memory SQLite database with the app schema and the given fixture rows. */
export function createTestDb(users: FixtureUser[]): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(schema);

  const hobbyNames = [...new Set(users.flatMap((u) => u.hobbies))].sort();
  const insertHobby = db.prepare("INSERT INTO hobbies (name) VALUES (?)");
  const hobbyIds = new Map<string, number>();
  for (const name of hobbyNames) {
    const result = insertHobby.run(name);
    hobbyIds.set(name, Number(result.lastInsertRowid));
  }

  const insertUser = db.prepare(
    "INSERT INTO users (first_name, last_name, age, nationality) VALUES (?, ?, ?, ?)"
  );
  const insertUserHobby = db.prepare("INSERT INTO user_hobbies (user_id, hobby_id) VALUES (?, ?)");

  for (const user of users) {
    const result = insertUser.run(user.firstName, user.lastName, user.age, user.nationality);
    const userId = Number(result.lastInsertRowid);
    for (const hobby of user.hobbies) {
      const hobbyId = hobbyIds.get(hobby);
      if (hobbyId !== undefined) insertUserHobby.run(userId, hobbyId);
    }
  }

  return db;
}
