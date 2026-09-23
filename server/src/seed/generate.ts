import { faker } from "@faker-js/faker";
import { HOBBIES } from "./hobbies.js";
import { NATIONALITIES } from "./nationalities.js";

export interface GeneratedUser {
  firstName: string;
  lastName: string;
  age: number;
  nationality: string;
  hobbies: string[];
}

/** Small string hash so a human-readable seed string can drive faker's numeric PRNG seed. */
function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return hash >>> 0;
}

/**
 * Deterministically generates `count` fake users. Calling this with the same
 * count + seed always produces the same dataset, so `npm run seed` is
 * reproducible and the SQLite file doesn't need to be committed.
 */
export function generateUsers(count: number, seed: string): GeneratedUser[] {
  faker.seed(hashSeed(seed));

  const weightedNationalities = NATIONALITIES.map((n) => ({ value: n.value, weight: n.weight }));

  const users: GeneratedUser[] = [];
  for (let i = 0; i < count; i++) {
    const sex = faker.person.sexType();
    const firstName = faker.person.firstName(sex);
    const lastName = faker.person.lastName();
    const age = faker.number.int({ min: 18, max: 90 });
    const nationality = faker.helpers.weightedArrayElement(weightedNationalities);
    const hobbyCount = faker.number.int({ min: 0, max: 10 });
    const hobbies = faker.helpers.arrayElements(HOBBIES, hobbyCount);

    users.push({ firstName, lastName, age, nationality, hobbies });
  }

  return users;
}
