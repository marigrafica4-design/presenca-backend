const supabase = require('../config/supabaseClient');

// GET /api/alunas — lista todas as alunas ativas
async function listar(req, res) {
  const { data, error } = await supabase
    .from('alunas')
    .select('*')
    .eq('ativo', true)
    .order('nome', { ascending: true });

  if (error) return res.status(500).json({ erro: error.message });
  return res.json(data);
}

// POST /api/alunas — cadastra uma nova aluna
async function criar(req, res) {
  const { nome } = req.body;
  if (!nome || !nome.trim()) {
    return res.status(400).json({ erro: 'O nome da aluna é obrigatório.' });
  }

  const { data, error } = await supabase
    .from('alunas')
    .insert({ nome: nome.trim() })
    .select()
    .single();

  if (error) return res.status(500).json({ erro: error.message });
  return res.status(201).json(data);
}

// PUT /api/alunas/:id — edita o nome de uma aluna
async function atualizar(req, res) {
  const { id } = req.params;
  const { nome } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({ erro: 'O nome da aluna é obrigatório.' });
  }

  const { data, error } = await supabase
    .from('alunas')
    .update({ nome: nome.trim() })
    .eq('id', id)
    .select()
    .single();

  if (error) return res.status(500).json({ erro: error.message });
  return res.json(data);
}

// DELETE /api/alunas/:id — inativa a aluna (soft delete, preserva histórico)
async function remover(req, res) {
  const { id } = req.params;

  const { error } = await supabase
    .from('alunas')
    .update({ ativo: false })
    .eq('id', id);

  if (error) return res.status(500).json({ erro: error.message });
  return res.json({ mensagem: 'Aluna removida com sucesso.' });
}

module.exports = { listar, criar, atualizar, remover };
