import { Router } from "express";

import {
    cadastrarEvento,
    deleteEvento,
    listEvento,
    listEventos,
    listTodosEventos,
    updateEvento,
} from "../controllers/eventosController.js";

import authMiddleware from "../middlewares/authMiddleware.js";

const eventoRouter = Router();

eventoRouter.use(authMiddleware);

eventoRouter.get("/historico", listTodosEventos);
eventoRouter.get("/", listEventos);
eventoRouter.get("/:id", listEvento);

eventoRouter.post("/", cadastrarEvento);

eventoRouter.put("/:id", updateEvento);

eventoRouter.delete("/:id", deleteEvento);

export default eventoRouter;
