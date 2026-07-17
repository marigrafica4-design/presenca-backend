const supabase = require('../config/supabaseClient');

// GET /api/dashboard?ano=2026&mes=7
// Retorna todas as estatísticas usadas no painel e nos gráficos.
async function estatisticas(req, res) {
  const { ano, mes } = req.query;

  try {
    // ---- Estatísticas do mês selecionado ----
    let presencasMes = [];
    if (ano && mes) {
      const ultimoDia = new Date(Number(ano), Number(mes), 0).getDate();
      const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`;
      const fim = `${ano}-${String(mes).padStart(2, '0')}-${ultimoDia}`;

      const { data, error } = await supabase
        .from('chamadas')
        .select('data, presencas(status, aluna_id, alunas(nome))')
        .gte('data', inicio)
        .lte('data', fim);

      if (error) throw error;
      presencasMes = data.flatMap((c) => c.presencas.map((p) => ({ ...p, data: c.data })));
    }

    const totalPresencasMes = presencasMes.filter((p) => p.status === 'presenca').length;
    const totalFaltasMes = presencasMes.filter((p) => p.status === 'falta').length;
    const totalRegistrosMes = presencasMes.length;
    const percentualPresencaMes = totalRegistrosMes
      ? Number(((totalPresencasMes / totalRegistrosMes) * 100).toFixed(1))
      : 0;
    const percentualFaltaMes = totalRegistrosMes
      ? Number(((totalFaltasMes / totalRegistrosMes) * 100).toFixed(1))
      : 0;

    // ---- Frequência individual por aluna (usando a view do banco) ----
    const { data: frequenciaAlunas, error: erroFreq } = await supabase
      .from('vw_frequencia_aluna')
      .select('*')
      .order('nome');

    if (erroFreq) throw erroFreq;

    // ---- Frequência por aluna dentro do mês selecionado (para o gráfico) ----
    const frequenciaMesPorAluna = {};
    presencasMes.forEach((p) => {
      const nome = p.alunas?.nome || 'Desconhecida';
      if (!frequenciaMesPorAluna[nome]) {
        frequenciaMesPorAluna[nome] = { nome, presencas: 0, faltas: 0 };
      }
      if (p.status === 'presenca') frequenciaMesPorAluna[nome].presencas += 1;
      else frequenciaMesPorAluna[nome].faltas += 1;
    });

    // ---- Evolução da frequência geral ao longo dos últimos 6 meses ----
    const hoje = new Date();
    const seiseMesesAtras = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1);
    const { data: historico6meses, error: erroHist } = await supabase
      .from('chamadas')
      .select('data, presencas(status)')
      .gte('data', seiseMesesAtras.toISOString().slice(0, 10));

    if (erroHist) throw erroHist;

    const evolucaoPorMes = {};
    historico6meses.forEach((c) => {
      const chave = c.data.slice(0, 7); // YYYY-MM
      if (!evolucaoPorMes[chave]) evolucaoPorMes[chave] = { mes: chave, presencas: 0, total: 0 };
      c.presencas.forEach((p) => {
        evolucaoPorMes[chave].total += 1;
        if (p.status === 'presenca') evolucaoPorMes[chave].presencas += 1;
      });
    });

    const evolucao = Object.values(evolucaoPorMes)
      .sort((a, b) => a.mes.localeCompare(b.mes))
      .map((m) => ({
        mes: m.mes,
        percentual: m.total ? Number(((m.presencas / m.total) * 100).toFixed(1)) : 0,
      }));

    return res.json({
      mes: {
        totalPresencas: totalPresencasMes,
        totalFaltas: totalFaltasMes,
        percentualPresenca: percentualPresencaMes,
        percentualFalta: percentualFaltaMes,
      },
      frequenciaAlunas, // frequência geral (histórico completo) por aluna
      frequenciaMes: Object.values(frequenciaMesPorAluna), // frequência do mês selecionado
      evolucao, // evolução da frequência geral nos últimos 6 meses
    });
  } catch (err) {
    console.error('[Dashboard] Erro:', err.message);
    return res.status(500).json({ erro: err.message });
  }
}

module.exports = { estatisticas };
