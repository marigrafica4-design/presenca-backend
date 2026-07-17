const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../config/supabaseClient');

// POST /api/auth/login
// Recebe email e senha, valida contra a tabela "usuarios" e retorna um JWT.
async function login(req, res) {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe email e senha.' });
    }

    const { data: usuario, error } = await supabase
      .from('usuarios')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .single();

    if (error || !usuario) {
      return res.status(401).json({ erro: 'Email ou senha inválidos.' });
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
    if (!senhaValida) {
      return res.status(401).json({ erro: 'Email ou senha inválidos.' });
    }

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email, nome: usuario.nome },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
    });
  } catch (err) {
    console.error('[Auth] Erro no login:', err.message);
    return res.status(500).json({ erro: 'Erro interno ao processar login.' });
  }
}

// GET /api/auth/verificar
// Usado pelo frontend para checar se o token salvo ainda é válido
// e manter a sessão ativa entre recarregamentos de página.
async function verificar(req, res) {
  return res.json({ usuario: req.usuario });
}

module.exports = { login, verificar };
