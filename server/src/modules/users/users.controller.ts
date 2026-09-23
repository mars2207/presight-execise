import type { Request, Response } from "express";
import { facetsQuerySchema, usersQuerySchema } from "./users.schema.js";
import { getFacets, listUsers } from "./users.service.js";

export function getUsersHandler(req: Request, res: Response): void {
  const query = usersQuerySchema.parse(req.query);
  res.json(listUsers(query));
}

export function getFacetsHandler(req: Request, res: Response): void {
  const query = facetsQuerySchema.parse(req.query);
  res.json(getFacets(query));
}
