const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const supabase = require('../config/supabaseClient');

// Busca os registros no mesmo formato usado pelo histórico, respeitando os filtros.
async function buscarRegistros({ ano, mes }) {
  let query = supabase
    .from('chamadas')
    .select('data, presencas(status, hora, alunas(nome))')
    .order('data', { ascending: true });

  if (ano && mes) {
    const ultimoDia = new Date(Number(ano), Number(mes), 0).getDate();
    query = query
      .gte('data', `${ano}-${String(mes).padStart(2, '0')}-01`)
      .lte('data', `${ano}-${String(mes).padStart(2, '0')}-${ultimoDia}`);
  } else if (ano) {
    query = query.gte('data', `${ano}-01-01`).lte('data', `${ano}-12-31`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// GET /api/exportar/pdf?ano=&mes=
async function exportarPdf(req, res) {
  try {
    const { ano, mes } = req.query;
    const chamadas = await buscarRegistros({ ano, mes });

    const doc = new PDFDocument({ margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=relatorio-presencas.pdf');
    doc.pipe(res);

    doc.fontSize(18).text('Relatório de Controle de Presença', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).fillColor('#555').text(
      `Gerado em ${new Date().toLocaleString('pt-BR')}${ano ? ` — Período: ${mes ? mes + '/' : ''}${ano}` : ''}`,
      { align: 'center' }
    );
    doc.moveDown(1.5);
    doc.fillColor('#000');

    chamadas.forEach((c) => {
      doc.fontSize(13).fillColor('#3730A3').text(`Chamada — ${formatarData(c.data)}`);
      doc.moveDown(0.3);
      doc.fontSize(10).fillColor('#000');
      c.presencas.forEach((p) => {
        const status = p.status === 'presenca' ? 'Presença' : 'Falta';
        doc.text(`• ${p.alunas?.nome || '—'}   —   ${status}   —   ${p.hora || ''}`);
      });
      doc.moveDown(0.8);
    });

    if (chamadas.length === 0) {
      doc.fontSize(11).text('Nenhum registro encontrado para o período selecionado.');
    }

    doc.end();
  } catch (err) {
    console.error('[Exportar PDF] Erro:', err.message);
    res.status(500).json({ erro: err.message });
  }
}

// GET /api/exportar/excel?ano=&mes=
async function exportarExcel(req, res) {
  try {
    const { ano, mes } = req.query;
    const chamadas = await buscarRegistros({ ano, mes });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Presenças');

    sheet.columns = [
      { header: 'Data', key: 'data', width: 14 },
      { header: 'Aluna', key: 'aluna', width: 24 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Hora', key: 'hora', width: 12 },
    ];

    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF3730A3' },
    };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    chamadas.forEach((c) => {
      c.presencas.forEach((p) => {
        sheet.addRow({
          data: formatarData(c.data),
          aluna: p.alunas?.nome || '—',
          status: p.status === 'presenca' ? 'Presença' : 'Falta',
          hora: p.hora || '',
        });
      });
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename=relatorio-presencas.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('[Exportar Excel] Erro:', err.message);
    res.status(500).json({ erro: err.message });
  }
}

function formatarData(dataIso) {
  const [ano, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}/${ano}`;
}

module.exports = { exportarPdf, exportarExcel };
