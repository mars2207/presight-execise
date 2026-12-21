import { z } from "zod";

export const SORT_FIELDS = ["first_name", "last_name", "age", "nationality"] as const;
export type SortField = (typeof SORT_FIELDS)[number];

/** Express's default query parser yields a string for one occurrence of a key
 *  and an array for repeated keys (`?hobby=a&hobby=b`) — normalize both to an array.
 *  Duplicates are dropped: the hobby filter compares matched hobbies against the
 *  list length, so `?hobby=a&hobby=a` would otherwise match no one. */
const toArray = (value: unknown): string[] => {
  if (value === undefined) return [];
  const values = (Array.isArray(value) ? value : [value]).map(String).filter((v) => v.length > 0);
  return [...new Set(values)];
};

const emptyToUndefined = (value: unknown): unknown => (value === "" ? undefined : value);

const filterFields = {
  q: z.preprocess(emptyToUndefined, z.string().trim().max(200).optional()),
  nationality: z.preprocess(toArray, z.array(z.string().min(1).max(100)).max(50)),
  hobby: z.preprocess(toArray, z.array(z.string().min(1).max(100)).max(50)),
};

export const usersQuerySchema = z.object({
  ...filterFields,
  sort: z.enum(SORT_FIELDS).default("first_name"),
  order: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export const facetsQuerySchema = z.object(filterFields);

export type UsersQuery = z.infer<typeof usersQuerySchema>;
export type FacetsQuery = z.infer<typeof facetsQuerySchema>;
