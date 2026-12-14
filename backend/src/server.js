import cors from "cors";
import "dotenv/config";
import express from "express";
import authRoutes from "./routes/auth.js";
import tarefaRouter from "./routes/tarefas.js";

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
app.use("/auth", authRoutes);
app.use("/tarefas", tarefaRouter);

app.listen(port, () => {
  console.log(`Servidor iniciado na porta ${port}`);
});
