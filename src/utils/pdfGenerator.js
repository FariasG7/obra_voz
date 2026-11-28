import { jsPDF } from 'jspdf';

export function gerarPdfDiario(diario, temAudio = false) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const margemX = 14;
  const larguraUtil = 182;
  let y = 18;

  // Cabeçalho
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('RDO - RELATÓRIO DIÁRIO DE OBRA', margemX, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`ID: ${diario.id}`, margemX, y);
  doc.text(`Data: ${diario.data_relatorio}`, 140, y);
  y += 6;

  doc.text(`Obra: ${diario.obra_id || 'Geral'}`, margemX, y);
  if (diario.setor_pavimento) {
    doc.text(`Setor/Pavimento: ${diario.setor_pavimento}`, 85, y);
  }
  y += 6;

  doc.text(`Áudio anexado: ${temAudio ? 'Sim' : 'Não'}`, margemX, y);
  y += 8;
  doc.line(margemX, y, margemX + larguraUtil, y);
  y += 8;

  const adicionarSecao = (titulo, conteudo) => {
    if (!conteudo) return;
    if (y > 260) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(titulo, margemX, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const linhas = doc.splitTextToSize(String(conteudo), larguraUtil);
    for (const linha of linhas) {
      if (y > 278) {
        doc.addPage();
        y = 18;
      }
      doc.text(linha, margemX, y);
      y += 5;
    }
    y += 4;
  };

  adicionarSecao('Relato das Atividades:', diario.relato_atividades);
  adicionarSecao('Ocorrências / Imprevistos:', diario.ocorrencias || 'Sem ocorrências registadas.');
  adicionarSecao('Observações:', diario.observacoes);
  adicionarSecao('Recomendações:', diario.recomendacoes);

  // Fotos anexadas
  if (Array.isArray(diario.fotosBase64) && diario.fotosBase64.length > 0) {
    for (let i = 0; i < diario.fotosBase64.length; i++) {
      const foto = diario.fotosBase64[i];
      if (y > 205) {
        doc.addPage();
        y = 18;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(`Foto ${i + 1}:`, margemX, y);
      y += 4;

      try {
        const formato = foto.includes('image/png') ? 'PNG' : 'JPEG';
        doc.addImage(foto, formato, margemX, y, 80, 60);
        y += 66;
      } catch (e) {
        doc.setFont('helvetica', 'normal');
        doc.text('[Não foi possível renderizar esta imagem no PDF]', margemX, y + 4);
        y += 10;
      }
    }
  }

  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  const nomeArquivo = `RDO_${diario.data_relatorio}_${diario.id.slice(0, 8)}.pdf`;

  return { blobUrl, nomeArquivo };
}
