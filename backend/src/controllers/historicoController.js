const supabase = require('../config/supabaseClient');

// GET /api/historico?data=&mes=&ano=&aluna=
// Retorna as chamadas (com suas presenças) filtradas pelos parâmetros informados.
async function listar(req, res) {
  const { data, mes, ano, aluna } = req.query;

  try {
    let query = supabase
      .from('chamadas')
      .select('id, data, atualizado_em, presencas(id, aluna_id, status, hora, alunas(id, nome))')
      .order('data', { ascending: false });

    if (data) {
      query = query.eq('data', data);
    } else if (ano && mes) {
      const ultimoDia = new Date(Number(ano), Number(mes), 0).getDate();
      query = query
        .gte('data', `${ano}-${String(mes).padStart(2, '0')}-01`)
        .lte('data', `${ano}-${String(mes).padStart(2, '0')}-${ultimoDia}`);
    } else if (ano) {
      query = query.gte('data', `${ano}-01-01`).lte('data', `${ano}-12-31`);
    }

    const { data: chamadas, error } = await query;
    if (error) throw error;

    let resultado = chamadas.map((c) => ({
      chamada_id: c.id,
      data: c.data,
      atualizado_em: c.atualizado_em,
      registros: c.presencas.map((p) => ({
        presenca_id: p.id,
        aluna_id: p.aluna_id,
        nome: p.alunas?.nome,
        status: p.status,
        hora: p.hora,
      })),
    }));

    // Filtro por nome de aluna aplicado em memória (após montar os registros)
    if (aluna && aluna.trim()) {
      const termo = aluna.trim().toLowerCase();
      resultado = resultado
        .map((c) => ({
          ...c,
          registros: c.registros.filter((r) => r.nome?.toLowerCase().includes(termo)),
        }))
        .filter((c) => c.registros.length > 0);
    }

    return res.json(resultado);
  } catch (err) {
    console.error('[Histórico] Erro ao listar:', err.message);
    return res.status(500).json({ erro: err.message });
  }
}

// PUT /api/historico/presenca/:id — edita o status de um registro individual
async function editarPresenca(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  if (!['presenca', 'falta'].includes(status)) {
    return res.status(400).json({ erro: 'Status inválido. Use "presenca" ou "falta".' });
  }

  const { data, error } = await supabase
    .from('presencas')
    .update({ status })
    .eq('id', id)
    .select()
    .single();

  if (error) return res.status(500).json({ erro: error.message });
  return res.json(data);
}

// DELETE /api/historico/chamada/:id — exclui uma chamada inteira do histórico
async function excluirChamada(req, res) {
  const { id } = req.params;
  const { error } = await supabase.from('chamadas').delete().eq('id', id);
  if (error) return res.status(500).json({ erro: error.message });
  return res.json({ mensagem: 'Registro excluído com sucesso.' });
}

module.exports = { listar, editarPresenca, excluirChamada };
