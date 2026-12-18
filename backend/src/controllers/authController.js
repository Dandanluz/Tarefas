import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import pool from "../config/database.js";

const REFRESH_DIAS = Number(process.env.REFRESH_EXPIRES_DAYS) || 7;

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

function gerarAccessToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    algorithm: "HS256",
  });
}

// POST /auth/register
export async function register(req, res) {
  try {
    const { nome, email, senha } = req.body;

    if (
      typeof nome !== "string" ||
      typeof email !== "string" ||
      typeof senha !== "string" ||
      !nome.trim() ||
      !email.trim() ||
      !senha
    ) {
      return res.status(400).json({ erro: "Informe nome, email e senha" });
    }

    if (nome.trim().length > 100 || email.trim().length > 150) {
      return res.status(400).json({ erro: "Nome ou email muito longo" });
    }

    if (senha.length < 8) {
      return res
        .status(400)
        .json({ erro: "A senha deve ter ao menos 8 caracteres" });
    }

    const emailNormalizado = email.trim().toLowerCase();
    const senhaHash = await bcrypt.hash(senha, 12);
    const resultado = await pool.query(
      `INSERT INTO users (nome, email, senha_hash)
       VALUES ($1, $2, $3)
       RETURNING id, nome, email`,
      [nome.trim(), emailNormalizado, senhaHash],
    );

    return res.status(201).json({
      mensagem: "Cadastro realizado com sucesso",
      usuario: resultado.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ erro: "Este email já está cadastrado" });
    }

    console.error("Erro no cadastro:", error);
    return res.status(500).json({ erro: "Erro interno ao realizar cadastro" });
  }
}

// "executor" pode ser o pool ou um client de transação
async function criarRefreshToken(
  executor,
  userId,
  familia = crypto.randomUUID(),
) {
  const token = crypto.randomBytes(48).toString("base64url");

  await executor.query(
    `INSERT INTO RefreshTokens (user_id, token_hash, familia, expira_em)
         VALUES ($1, $2, $3, NOW() + make_interval(days => $4::int))`,
    [userId, hashToken(token), familia, REFRESH_DIAS],
  );

  return token;
}

// Hash falso usado quando o email não existe, para que o tempo de resposta
// seja parecido com o de um email existente (evita descobrir emails cadastrados)
const HASH_FALSO = await bcrypt.hash("senha-falsa", 12);

// POST /auth/login
export async function login(req, res) {
  try {
    const { email, senha } = req.body;

    // Verifica se os campos foram preenchidos
    if (
      typeof email !== "string" ||
      typeof senha !== "string" ||
      !email.trim() ||
      !senha
    ) {
      return res.status(400).json({
        erro: "Informe email e senha",
      });
    }

    // Busca o administrador pelo email
    const resultado = await pool.query(
      `SELECT id, nome, email, senha_hash
             FROM users
             WHERE email = $1`,
      [email.trim().toLowerCase()],
    );

    const user = resultado.rows[0];

    // Compara a senha informada com o hash do banco
    // (se o admin não existir, compara com o hash falso)
    const senhaValida = await bcrypt.compare(
      senha,
      user ? user.senha_hash : HASH_FALSO,
    );

    if (!user || !senhaValida) {
      return res.status(401).json({
        erro: "Email ou senha incorretos",
      });
    }

    // Gera o token JWT
    const token = gerarAccessToken(user.id);
    const refreshToken = await criarRefreshToken(pool, user.id);

    return res.status(200).json({
      mensagem: "Login realizado com sucesso",
      usuario: { id: user.id, nome: user.nome, email: user.email },
      token,
      refreshToken,
    });
  } catch (error) {
    console.error("Erro no login:", error);

    return res.status(500).json({
      erro: "Erro interno ao realizar login",
    });
  }
}

// GET /auth/me
export function getMe(req, res) {
  return res.status(200).json({
    usuario: req.user,
  });
}

// POST /auth/refresh
export async function refresh(req, res) {
  const { refreshToken } = req.body;

  if (typeof refreshToken !== "string" || !refreshToken) {
    return res.status(400).json({ erro: "Informe o refreshToken" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const resultado = await client.query(
      `SELECT id, user_id, familia, expira_em, revogado_em
             FROM RefreshTokens
             WHERE token_hash = $1
             FOR UPDATE`,
      [hashToken(refreshToken)],
    );

    const atual = resultado.rows[0];

    if (!atual) {
      await client.query("ROLLBACK");
      return res.status(401).json({ erro: "Refresh token inválido" });
    }

    // Token já usado/revogado sendo reapresentado: possível roubo.
    // Revoga toda a família e obriga novo login.
    if (atual.revogado_em) {
      await client.query(
        `UPDATE RefreshTokens
                 SET revogado_em = NOW()
                 WHERE familia = $1 AND revogado_em IS NULL`,
        [atual.familia],
      );
      await client.query("COMMIT");
      return res.status(401).json({ erro: "Refresh token inválido" });
    }

    if (new Date(atual.expira_em) <= new Date()) {
      await client.query("ROLLBACK");
      return res.status(401).json({ erro: "Refresh token expirado" });
    }

    // Rotação: revoga o atual e emite um novo na mesma família
    await client.query(
      "UPDATE RefreshTokens SET revogado_em = NOW() WHERE id = $1",
      [atual.id],
    );

    const novoRefresh = await criarRefreshToken(
      client,
      atual.user_id,
      atual.familia,
    );

    await client.query("COMMIT");

    return res.status(200).json({
      token: gerarAccessToken(atual.user_id),
      refreshToken: novoRefresh,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Erro no refresh:", error);
    return res.status(500).json({ erro: "Erro interno ao renovar token" });
  } finally {
    client.release();
  }
}

// POST /auth/logout
export async function logout(req, res) {
  const { refreshToken } = req.body;

  if (typeof refreshToken === "string" && refreshToken) {
    await pool.query(
      `UPDATE RefreshTokens
             SET revogado_em = NOW()
             WHERE token_hash = $1 AND revogado_em IS NULL`,
      [hashToken(refreshToken)],
    );
  }

  // Sempre 204, para não revelar se o token existia
  return res.status(204).send();
}

// POST /auth/google  { idToken }
// Valida o token do Google, cria a conta se for a primeira vez e abre a sessão.
export async function loginGoogle(req, res) {
  try {
    const { idToken } = req.body;
    const clientIds = (process.env.GOOGLE_CLIENT_IDS || "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);

    if (typeof idToken !== "string" || !idToken) {
      return res.status(400).json({ erro: "Informe o idToken do Google" });
    }
    if (!clientIds.length) {
      return res.status(500).json({ erro: "Login com Google não configurado" });
    }

    const { OAuth2Client } = await import("google-auth-library");
    const ticket = await new OAuth2Client()
      .verifyIdToken({ idToken, audience: clientIds })
      .catch(() => null);
    const dados = ticket?.getPayload();

    if (!dados?.email || !dados.email_verified) {
      return res.status(401).json({ erro: "Conta Google inválida" });
    }

    const email = dados.email.trim().toLowerCase();
    let { rows } = await pool.query(
      "SELECT id, nome, email FROM users WHERE email = $1",
      [email],
    );

    if (!rows[0]) {
      // Conta criada pelo Google: a senha é aleatória e nunca é usada.
      const senhaHash = await bcrypt.hash(
        crypto.randomBytes(32).toString("hex"),
        12,
      );
      ({ rows } = await pool.query(
        `INSERT INTO users (nome, email, senha_hash)
         VALUES ($1, $2, $3) RETURNING id, nome, email`,
        [(dados.name || email).slice(0, 100), email, senhaHash],
      ));
    }

    const user = rows[0];
    return res.status(200).json({
      mensagem: "Login realizado com sucesso",
      usuario: user,
      token: gerarAccessToken(user.id),
      refreshToken: await criarRefreshToken(pool, user.id),
    });
  } catch (error) {
    console.error("Erro no login com Google:", error);
    return res.status(500).json({ erro: "Erro interno ao entrar com Google" });
  }
}
