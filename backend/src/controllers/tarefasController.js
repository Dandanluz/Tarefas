import pool from "../config/database.js";

function validarId(id) {
  return /^\d+$/.test(String(id));
}

// GET /tarefas/me
// Listar todas as tarefas não concluidas
export async function listTarefas(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, titulo, data_vencimento
        FROM tarefas
        WHERE concluida = FALSE AND user_id = $1
        ORDER BY titulo`,
      [req.user.id],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao listar tarefas não concluidas",
    });
  }
}

// GET /tarefas/:id
// Listar uma tarefa em especifico
export async function listTarefa(req, res) {
  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({ erro: "ID inválido" });
    }

    const result = await pool.query(
      `SELECT id, titulo, descricao, data_vencimento, concluida
        FROM tarefas
        WHERE id = $1 AND user_id = $2`,
      [id, req.user.id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ erro: "Tarefa não encontrada" });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao listar a tarefa",
    });
  }
}

// GET /tarefas
// Listar todas as tarefas
export async function listTodasTarefas(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, titulo, data_vencimento, concluida
        FROM tarefas
        WHERE user_id = $1
        ORDER BY titulo`,
      [req.user.id],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao listar todas as tarefas",
    });
  }
}

// Verificação de data
function validarData(data) {
  if (typeof data !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return false;
  }

  const [ano, mes, dia] = data.split("-").map(Number);
  const dataValidada = new Date(ano, mes - 1, dia);

  return (
    dataValidada.getFullYear() === ano &&
    dataValidada.getMonth() === mes - 1 &&
    dataValidada.getDate() === dia
  );
}

// POST /tarefas
// Cadastrar uma tarefa
export async function cadastrarTarefa(req, res) {
  try {
    const { titulo, descricao, data_vencimento } = req.body;

    if (
      !titulo ||
      typeof titulo !== "string" ||
      typeof descricao !== "string" ||
      !validarData(data_vencimento)
    ) {
      return res.status(400).json({
        erro: "Informe título, descrição e uma data de vencimento válida",
      });
    }

    const result = await pool.query(
      `INSERT INTO tarefas (titulo, descricao, data_vencimento, user_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, titulo, descricao, data_vencimento, concluida`,
      [titulo.trim(), descricao.trim(), data_vencimento, req.user.id],
    );

    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);

    return res.status(500).json({ erro: "Erro ao cadastrar tarefa" });
  }
}

// PUT /tarefas/:id
// Atualizar titulo, descrição e data de vencimento
export async function updateTarefa(req, res) {
  try {
    const { id } = req.params;
    const { titulo, descricao, data_vencimento } = req.body;

    if (!validarId(id)) {
      return res.status(400).json({ erro: "ID inválido" });
    }

    if (
      titulo === undefined &&
      descricao === undefined &&
      data_vencimento === undefined
    ) {
      return res.status(400).json({
        erro: "Informe pelo menos um campo para atualizar",
      });
    }

    if (
      titulo !== undefined &&
      (typeof titulo !== "string" || !titulo.trim())
    ) {
      return res.status(400).json({
        erro: "Informe um titulo",
      });
    }

    if (
      descricao !== undefined &&
      (typeof descricao !== "string" || !descricao.trim())
    ) {
      return res.status(400).json({
        erro: "Informe uma descrição",
      });
    }

    if (data_vencimento !== undefined && !validarData(data_vencimento)) {
      return res.status(400).json({
        erro: "Informe uma data de vencimento válida",
      });
    }

    const result = await pool.query(
      `UPDATE tarefas
      SET titulo = COALESCE($1, titulo),
        descricao = COALESCE($2, descricao),
        data_vencimento = COALESCE($3, data_vencimento)
      WHERE id = $4 AND user_id = $5
      RETURNING id, titulo, descricao, data_vencimento, concluida`,
      [
        titulo !== undefined ? titulo.trim() : null,
        descricao !== undefined ? descricao.trim() : null,
        data_vencimento ?? null,
        id,
        req.user.id,
      ],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        erro: "Tarefa não encontrada",
      });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao atualizar tarefa",
    });
  }
}

// PATCH /tarefas/:id/concluida
// Marcar como concluida ou não concluida
export async function atualizarConclusao(req, res) {
  try {
    const { id } = req.params;
    const { concluida } = req.body;

    if (!validarId(id)) {
      return res.status(400).json({ erro: "ID inválido" });
    }

    if (typeof concluida !== "boolean") {
      return res.status(400).json({
        erro: "Informe se foi concluido ou não",
      });
    }
    const result = await pool.query(
      `UPDATE tarefas
      SET concluida = $1
      WHERE id = $2 AND user_id = $3
      RETURNING id, titulo, concluida`,
      [concluida, id, req.user.id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        erro: "Tarefa não encontrada",
      });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao atualizar",
    });
  }
}

// DELETE /tarefas/:id
// Excluir tarefa
export async function deleteTarefa(req, res) {
  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({ erro: "ID inválido" });
    }

    const result = await pool.query(
      `DELETE FROM tarefas
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.user.id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        erro: "Tarefa não encontrada",
      });
    }

    return res.status(204).send();
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao excluir tarefa",
    });
  }
}
