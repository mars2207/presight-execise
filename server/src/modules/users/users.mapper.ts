import type { User, UserRowWithHobbies } from "./users.types.js";

/** Deterministically spreads hues around the color wheel using the golden angle,
 *  so adjacent ids get visually distinct (not just incrementally shifted) colors. */
function hueForId(id: number): number {
  return Math.round((id * 137.508) % 360);
}

function initialsFor(firstName: string, lastName: string): string {
  const first = firstName.charAt(0) ?? "";
  const last = lastName.charAt(0) ?? "";
  return `${first}${last}`.toUpperCase() || "?";
}

function avatarUrl(id: number, firstName: string, lastName: string): string {
  const initials = encodeURIComponent(initialsFor(firstName, lastName));
  return `/api/avatars/${id}.svg?initials=${initials}&hue=${hueForId(id)}`;
}

export function toUser(row: UserRowWithHobbies): User {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    age: row.age,
    nationality: row.nationality,
    hobbies: row.hobbies,
    avatar: avatarUrl(row.id, row.first_name, row.last_name),
  };
}
