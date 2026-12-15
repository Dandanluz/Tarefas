import pool from "../config/database.js";

function validarId(id) {
  return /^\d+$/.test(String(id));
}

// GET /eventos/historico
// Listar todos os eventos
export async function listTodosEventos(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, titulo, inicio, fim
            FROM eventos
            WHERE user_id = $1
            ORDER BY inicio`,
      [req.user.id],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao listar todos os eventos",
    });
  }
}

// GET /eventos
// Listar os eventos não terminados
export async function listEventos(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, titulo, inicio, fim
            FROM eventos
            WHERE user_id = $1
                AND fim > NOW()
            ORDER BY inicio`,
      [req.user.id],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao listar eventos",
    });
  }
}

// GET /eventos/:id
// Detalhart um evento em especifico
export async function listEvento(req, res) {
  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({ erro: "ID inválido" });
    }

    const result = await pool.query(
      `SELECT id, titulo, descricao, inicio, fim, dia_inteiro
            FROM eventos
            WHERE user_id = $1 AND id = $2
            ORDER BY inicio`,
      [req.user.id, id],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao selecionar evento",
    });
  }
}

function validarTimestamp(valor) {
  if (
    typeof valor !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      valor,
    )
  ) {
    return false;
  }

  return Number.isFinite(Date.parse(valor));
}

// POST /eventos
// Cadastrando evento
export async function cadastrarEvento(req, res) {
  try {
    const { titulo, descricao, inicio, fim, dia_inteiro } = req.body;

    if (
      !titulo ||
      typeof titulo !== "string" ||
      typeof descricao !== "string"
    ) {
      return res.status(400).json({
        erro: "Informe título e descrição",
      });
    }

    if (!validarTimestamp(inicio) || (fim != null && !validarTimestamp(fim))) {
      return res.status(400).json({
        erro: "Informe datas válidas no formato ISO 8601 com fuso horário",
      });
    }

    if (typeof dia_inteiro !== "boolean") {
      return res.status(400).json({
        erro: "Informe se será o dia inteiro ou não",
      });
    }

    const result = await pool.query(
      `INSERT INTO eventos (titulo, descricao, inicio, fim, dia_inteiro, user_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, titulo, descricao, inicio, fim, dia_inteiro`,
      [titulo.trim(), descricao.trim(), inicio, fim, dia_inteiro, req.user.id],
    );

    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao cadastrar evento",
    });
  }
}

// PUT /eventos/:id
// Atualizar titulo, descrição, inicio e fim
export async function updateEvento(req, res) {
  try {
    const { id } = req.params;
    const { titulo, descricao, inicio, fim, dia_inteiro } = req.body;

    if (!validarId(id)) {
      return res.status(400).json({ erro: "ID inválido" });
    }

    if (
      titulo === undefined &&
      descricao === undefined &&
      inicio === undefined &&
      fim === undefined &&
      dia_inteiro === undefined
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

    if (inicio !== undefined && !validarTimestamp(inicio)) {
      return res.status(400).json({
        erro: "Informe um inicio valido",
      });
    }

    if (dia_inteiro !== undefined && typeof dia_inteiro !== "boolean") {
      return res.status(400).json({
        erro: "Informe se será o dia inteiro ou não",
      });
    }
    if (fim !== undefined && !validarTimestamp(fim)) {
      return res.status(400).json({
        erro: "Informe um fim valido",
      });
    }

    const result = await pool.query(
      `UPDATE eventos
      SET titulo = COALESCE($1, titulo),
        descricao = COALESCE($2, descricao),
        inicio = COALESCE($3, inicio),
        fim = COALESCE($4, fim),
        dia_inteiro = COALESCE($5, dia_inteiro)
      WHERE id = $6 AND user_id = $7
      RETURNING id, titulo, descricao, inicio, fim, dia_inteiro`,
      [
        titulo !== undefined ? titulo.trim() : null,
        descricao !== undefined ? descricao.trim() : null,
        inicio ?? null,
        fim ?? null,
        dia_inteiro ?? null,
        id,
        req.user.id,
      ],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        erro: "Evento não encontrado",
      });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao atualizar evento",
    });
  }
}

// DELETE /tarefas/:id
// Excluir tarefa
export async function deleteEvento(req, res) {
  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({ erro: "ID inválido" });
    }

    const result = await pool.query(
      `DELETE FROM eventos
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.user.id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        erro: "Evento não encontrado",
      });
    }

    return res.status(204).send();
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao excluir evento",
    });
  }
}
