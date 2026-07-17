const supabase = require('../config/supabaseClient');

// GET /api/chamadas/mes?ano=2026&mes=7
// Retorna as datas do mês que já possuem chamada registrada,
// usado para destacar os dias no calendário.
async function listarPorMes(req, res) {
  const { ano, mes } = req.query;
  if (!ano || !mes) {
    return res.status(400).json({ erro: 'Informe ano e mes.' });
  }

  const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`;
  const ultimoDia = new Date(Number(ano), Number(mes), 0).getDate();
  const fim = `${ano}-${String(mes).padStart(2, '0')}-${ultimoDia}`;

  const { data, error } = await supabase
    .from('chamadas')
    .select('id, data')
    .gte('data', inicio)
    .lte('data', fim);

  if (error) return res.status(500).json({ erro: error.message });
  return res.json(data);
}

// GET /api/chamadas/data/:data — retorna a chamada de um dia específico
// já cruzada com todas as alunas ativas (para preencher a tela de registro).
async function buscarPorData(req, res) {
  const { data: dataParam } = req.params;

  const { data: alunas, error: erroAlunas } = await supabase
    .from('alunas')
    .select('id, nome')
    .eq('ativo', true)
    .order('nome');

  if (erroAlunas) return res.status(500).json({ erro: erroAlunas.message });

  const { data: chamada, error: erroChamada } = await supabase
    .from('chamadas')
    .select('id, data')
    .eq('data', dataParam)
    .maybeSingle();

  if (erroChamada) return res.status(500).json({ erro: erroChamada.message });

  let presencasMap = {};
  if (chamada) {
    const { data: presencas, error: erroPresencas } = await supabase
      .from('presencas')
      .select('aluna_id, status, hora')
      .eq('chamada_id', chamada.id);

    if (erroPresencas) return res.status(500).json({ erro: erroPresencas.message });
    presencasMap = Object.fromEntries(
      presencas.map((p) => [p.aluna_id, { status: p.status, hora: p.hora }])
    );
  }

  const lista = alunas.map((a) => ({
    aluna_id: a.id,
    nome: a.nome,
    status: presencasMap[a.id]?.status || null,
    hora: presencasMap[a.id]?.hora || null,
  }));

  return res.json({
    chamada_id: chamada ? chamada.id : null,
    data: dataParam,
    alunas: lista,
  });
}

// POST /api/chamadas
// Body: { data: 'YYYY-MM-DD', registros: [{ aluna_id, status }] }
// Cria (ou atualiza, se já existir) a chamada do dia e salva a presença/falta
// de cada aluna, com data e hora do registro.
async function salvar(req, res) {
  const { data: dataChamada, registros } = req.body;

  if (!dataChamada || !Array.isArray(registros) || registros.length === 0) {
    return res.status(400).json({ erro: 'Informe a data e ao menos um registro de presença.' });
  }

  const statusInvalido = registros.find((r) => !['presenca', 'falta'].includes(r.status));
  if (statusInvalido) {
    return res.status(400).json({ erro: 'Status inválido. Use "presenca" ou "falta".' });
  }

  try {
    // 1) upsert da chamada (garante uma linha por data)
    const { data: chamada, error: erroChamada } = await supabase
      .from('chamadas')
      .upsert({ data: dataChamada }, { onConflict: 'data' })
      .select()
      .single();

    if (erroChamada) throw erroChamada;

    // 2) upsert das presenças (respeita a constraint unique(chamada_id, aluna_id))
    const agora = new Date();
    const horaAtual = agora.toTimeString().slice(0, 8);

    const linhas = registros.map((r) => ({
      chamada_id: chamada.id,
      aluna_id: r.aluna_id,
      status: r.status,
      hora: horaAtual,
    }));

    const { error: erroPresencas } = await supabase
      .from('presencas')
      .upsert(linhas, { onConflict: 'chamada_id,aluna_id' });

    if (erroPresencas) throw erroPresencas;

    return res.status(201).json({ mensagem: 'Chamada salva com sucesso.', chamada_id: chamada.id });
  } catch (err) {
    console.error('[Chamadas] Erro ao salvar:', err.message);
    return res.status(500).json({ erro: 'Erro ao salvar a chamada: ' + err.message });
  }
}

// DELETE /api/chamadas/:id — exclui a chamada inteira (e as presenças em cascata)
async function excluir(req, res) {
  const { id } = req.params;

  const { error } = await supabase.from('chamadas').delete().eq('id', id);
  if (error) return res.status(500).json({ erro: error.message });

  return res.json({ mensagem: 'Chamada excluída com sucesso.' });
}

module.exports = { listarPorMes, buscarPorData, salvar, excluir };
