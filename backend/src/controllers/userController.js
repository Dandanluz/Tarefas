import pool from "../config/database.js";

// PUT /users/:id
// Atualização do nome e e-mail
export async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { nome, email } = req.body;

    if (nome === undefined && email === undefined) {
      return res.status(400).json({
        erro: "Informe pelo menos um campo para atualizar",
      });
    }

    if (nome !== undefined && (typeof nome !== "string" || !nome.trim())) {
      return res.status(400).json({
        erro: "Informe um nome válido",
      });
    }

    if (email !== undefined && (typeof email !== "string" || !email.trim())) {
      return res.status(400).json({
        erro: "Informe um e-mail válido",
      });
    }

    const result = await pool.query(
      `UPDATE users
             SET nome = COALESCE($1, nome),
                 email = COALESCE($2, email)
             WHERE id = $3
             RETURNING id, nome, email`,
      [
        nome !== undefined ? nome.trim() : null,
        email !== undefined ? email.trim() : null,
        id,
      ],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        erro: "User não encontrado",
      });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      erro: "Erro ao atualizar user",
    });
  }
}
