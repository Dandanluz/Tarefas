import { Router } from "express";

import {
    atualizarConclusao,
    cadastrarTarefa,
    deleteTarefa,
    listTarefa,
    listTarefas,
    listTodasTarefas,
    updateTarefa,
} from "../controllers/tarefasController.js";

import authMiddleware from "../middlewares/authMiddleware.js";

const tarefaRouter = Router();

tarefaRouter.use(authMiddleware);

tarefaRouter.get("/me", listTarefas);
tarefaRouter.get("/", listTodasTarefas);
tarefaRouter.get("/:id", listTarefa);

tarefaRouter.post("/", cadastrarTarefa);

tarefaRouter.put("/:id", updateTarefa);

tarefaRouter.patch("/:id/concluida", atualizarConclusao);

tarefaRouter.delete("/:id", deleteTarefa);

export default tarefaRouter;
