import { Router } from "express";
import { getFacetsHandler, getUsersHandler } from "./users.controller.js";

export const usersRouter = Router();

usersRouter.get("/facets", getFacetsHandler);
usersRouter.get("/", getUsersHandler);
