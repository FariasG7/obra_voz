// src/MainContent.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import './App.css';
import {
  FaMicrophone,
  FaCamera,
  FaPaperclip,
  FaRegFilePdf,
  FaTrash,
  FaPlus,
  FaSignOutAlt,
  FaTimes,
  FaDownload
} from 'react-icons/fa';
import { useAuth } from './context/AuthContext';

const MEDICAO_PADRAO = () => ([
  {
    id: Date.now(),
    tipo: 'cofragem',
    nome: 'Pilar',
    quantidade: 1,
    largura: '',
    altura: '',
    comprimento: ''
  }
]);

function MainContent() {
  const { logout } = useAuth();

  const [texto, setTexto] = useState(() => localStorage.getItem('diario_texto') || '');
  const [fotos, setFotos] = useState([]);
  const [tipoMedicaoGlobal, setTipoMedicaoGlobal] = useState('cofragem');

  const [medicoes, setMedicoes] = useState(() => {
    try {
      const salva = JSON.parse(localStorage.getItem('diario_medicoes') || 'null');
      return Array.isArray(salva) && salva.length > 0 ? salva : MEDICAO_PADRAO();
    } catch {
      return MEDICAO_PADRAO();
    }
  });

  const [status, setStatus] = useState('Aguardando...');
  const [gravando, setGravando] = useState(false);
  const [clima, setClima] = useState('Buscando localização...');

  const [pdfUrl, setPdfUrl] = useState(null);
  const [nomePdfGerado, setNomePdfGerado] = useState('');

  const recognitionRef = useRef(null);
  const wakeLockRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem('diario_texto', texto);
      localStorage.setItem('diario_medicoes', JSON.stringify(medicoes));
    } catch (err) {
      console.warn('Falha ao persistir rascunho no localStorage:', err);
    }
  }, [texto, medicoes]);

  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  const buscarClima = useCallback(async () => {
    if (!navigator.geolocation) {
      setClima('GPS Indisponível');
      return;
    }

    const apiKey = import.meta.env.VITE_WEATHER_API_KEY;
    if (!apiKey) {
      setClima('Clima pendente (API no backend)');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric&lang=pt_br`
          );
          const data = await res.json();
          if (data?.main && data?.weather?.[0]) {
            setClima(`${Math.round(data.main.temp)}°C | ${data.weather[0].description}`);
          } else {
            setClima('Clima indisponível');
          }
        } catch {
          setClima('Erro ao carregar clima');
        }
      },
      () => {
        setClima('Permissão de localização negada');
      }
    );
  }, []);

  useEffect(() => {
    buscarClima();
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.lang = 'pt-PT';
      rec.continuous = true;
      rec.interimResults = false;

      rec.onresult = (e) => {
        const result = e.results[e.results.length - 1][0].transcript;
        setTexto((prev) => prev + (prev ? ' ' : '') + result);
      };

      rec.onerror = () => {
        setGravando(false);
        setStatus('Erro na captura de áudio');
      };

      rec.onend = () => setGravando(false);
      recognitionRef.current = rec;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [buscarClima]);

  const alternarGravacao = async () => {
    if (!recognitionRef.current) {
      setStatus('⚠️ Voz não suportada neste navegador.');
      return;
    }

    if (!gravando) {
      try {
        if ('wakeLock' in navigator) {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
        }
        recognitionRef.current.start();
        setGravando(true);
        setStatus('🟢 Gravando...');
      } catch {
        setStatus('Erro ao acessar microfone');
      }
    } else {
      recognitionRef.current.stop();
      wakeLockRef.current?.release?.();
      setGravando(false);
      setStatus('✅ Áudio processado');
    }
  };

  const handleFoto = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setFotos((prev) => [...prev, reader.result]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removerFoto = (index) => {
    setFotos((prev) => prev.filter((_, i) => i !== index));
  };

  const adicionarLinhaMedicao = () => {
    setMedicoes((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        tipo: tipoMedicaoGlobal,
        nome: 'Pilar',
        quantidade: 1,
        largura: '',
        altura: '',
        comprimento: ''
      }
    ]);
  };

  const atualizarMedicao = (id, campo, valor) => {
    setMedicoes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [campo]: valor } : item))
    );
  };

  const removerLinhaMedicao = (id) => {
    setMedicoes((prev) => prev.filter((item) => item.id !== id));
  };

  const limparFormulario = () => {
    const medicaoInicial = MEDICAO_PADRAO();
    setTexto('');
    setFotos([]);
    setMedicoes(medicaoInicial);

    localStorage.removeItem('diario_texto');
    localStorage.setItem('diario_medicoes', JSON.stringify(medicaoInicial));
  };

  const calcularTotalItem = (tipo, qtd, larg, alt, comp) => {
    const q = parseFloat(qtd) || 1;
    const l = parseFloat(larg) || 0;
    const a = parseFloat(alt) || 0;
    const c = parseFloat(comp) || 0;

    if (tipo === 'cofragem') {
      let areaUnitaria = 0;
      if (l > 0 && a > 0 && c > 0) {
        areaUnitaria = 2 * (l + c) * a;
      } else if (l > 0 && a > 0) {
        areaUnitaria = l * a;
      } else if (c > 0 && a > 0) {
        areaUnitaria = c * a;
      } else if (l > 0 && c > 0) {
        areaUnitaria = l * c;
      }
      return (q * areaUnitaria).toFixed(2);
    }

    const factorL = l > 0 ? l : 1;
    const factorA = a > 0 ? a : 1;
    const factorC = c > 0 ? c : 1;

    if (l === 0 && a === 0 && c === 0) return '0.00';
    return (q * factorL * factorA * factorC).toFixed(2);
  };

  const gerarPDF = () => {
    try {
      setStatus('⏳ Gerando PDF...');
      const doc = new jsPDF();
      const largura = doc.internal.pageSize.getWidth();
      const alturaPagina = doc.internal.pageSize.getHeight();

      doc.setFontSize(16);
      doc.text('RELATÓRIO DIÁRIO DE OBRA', 15, 20);

      doc.setFontSize(9);
      doc.text(
        `Data: ${new Date().toLocaleDateString('pt-PT')}`,
        largura - 15,
        16,
        { align: 'right' }
      );

      const climaLimpo = clima
        ? clima.replace(/[\u{1F300}-\u{1F6FF}\u{2600}-\u{26FF}]/gu, '').trim()
        : 'Não informado';
      doc.text(`Clima: ${climaLimpo}`, largura - 15, 22, { align: 'right' });

      doc.line(15, 26, largura - 15, 26);

      doc.setFontSize(11);
      doc.setTextColor(0, 102, 204);
      doc.text('RELATO:', 15, 35);
      doc.setTextColor(0);

      const relatoTexto = texto && texto.trim() !== '' ? texto : 'Sem relato informado.';
      const textSplit = doc.splitTextToSize(relatoTexto, largura - 30);
      doc.text(textSplit, 15, 42);

      let yAtual = 42 + textSplit.length * 6 + 10;

      const linhasCofragem = medicoes.filter(
        (m) =>
          m.tipo === 'cofragem' &&
          (m.nome || m.comprimento || m.largura || m.altura)
      );
      const linhasBetao = medicoes.filter(
        (m) =>
          m.tipo === 'betao' &&
          (m.nome || m.comprimento || m.largura || m.altura)
      );

      if (linhasCofragem.length > 0) {
        doc.setFontSize(11);
        doc.setTextColor(0, 102, 204);
        doc.text('COFRAGEM (m²)', 15, yAtual);

        let somaTotalCofragem = 0;
        const dadosCofragem = linhasCofragem.map((l) => {
          const tot = calcularTotalItem(
            'cofragem',
            l.quantidade,
            l.largura,
            l.altura,
            l.comprimento
          );
          somaTotalCofragem += parseFloat(tot);
          return [
            l.nome || '-',
            l.quantidade || '1',
            l.largura || '0',
            l.altura || '0',
            l.comprimento || '0',
            `${tot} m²`
          ];
        });

        dadosCofragem.push([
          {
            content: 'TOTAL GERAL DE COFRAGEM',
            colSpan: 5,
            styles: { halign: 'right', fontStyle: 'bold' }
          },
          {
            content: `${somaTotalCofragem.toFixed(2)} m²`,
            styles: { fontStyle: 'bold', fillColor: [230, 240, 255] }
          }
        ]);

        autoTable(doc, {
          startY: yAtual + 4,
          head: [
            [
              'Elemento',
              'Qtd',
              'Largura (m)',
              'Altura (m)',
              'Comprimento (m)',
              'Total (m²)'
            ]
          ],
          body: dadosCofragem,
          styles: { halign: 'center', fontSize: 9 },
          headStyles: { fillColor: [0, 102, 204] },
          theme: 'grid'
        });
        yAtual = doc.lastAutoTable.finalY + 10;
      }

      if (linhasBetao.length > 0) {
        doc.setFontSize(11);
        doc.setTextColor(40, 167, 69);
        doc.text('BETÃO (m³)', 15, yAtual);

        let somaTotalBetao = 0;
        const dadosBetao = linhasBetao.map((l) => {
          const tot = calcularTotalItem(
            'betao',
            l.quantidade,
            l.largura,
            l.altura,
            l.comprimento
          );
          somaTotalBetao += parseFloat(tot);
          return [
            l.nome || '-',
            l.quantidade || '1',
            l.largura || '0',
            l.altura || '0',
            l.comprimento || '0',
            `${tot} m³`
          ];
        });

        dadosBetao.push([
          {
            content: 'TOTAL GERAL DE BETÃO',
            colSpan: 5,
            styles: { halign: 'right', fontStyle: 'bold' }
          },
          {
            content: `${somaTotalBetao.toFixed(2)} m³`,
            styles: { fontStyle: 'bold', fillColor: [230, 245, 230] }
          }
        ]);

        autoTable(doc, {
          startY: yAtual + 4,
          head: [
            [
              'Elemento',
              'Qtd',
              'Largura (m)',
              'Altura (m)',
              'Comprimento (m)',
              'Total (m³)'
            ]
          ],
          body: dadosBetao,
          styles: { halign: 'center', fontSize: 9 },
          headStyles: { fillColor: [40, 167, 69] },
          theme: 'grid'
        });
        yAtual = doc.lastAutoTable.finalY + 10;
      }

      if (fotos.length > 0) {
        if (yAtual > alturaPagina - 60) {
          doc.addPage();
          yAtual = 20;
        }
        doc.setFontSize(11);
        doc.setTextColor(0, 102, 204);
        doc.text('REGISTOS FOTOGRÁFICOS:', 15, yAtual);
        yAtual += 8;

        const largFoto = 55;
        const altFoto = 45;
        const espacamento = 7;
        let xAtual = 15;

        fotos.forEach((fotoBase64) => {
          if (yAtual + altFoto > alturaPagina - 20) {
            doc.addPage();
            yAtual = 20;
            xAtual = 15;
          }
          try {
            doc.addImage(fotoBase64, 'JPEG', xAtual, yAtual, largFoto, altFoto);
          } catch (e) {
            console.error('Erro ao renderizar imagem no PDF', e);
          }
          xAtual += largFoto + espacamento;
          if (xAtual + largFoto > largura - 15) {
            xAtual = 15;
            yAtual += altFoto + espacamento;
          }
        });
      }

      const pdfBlob = doc.output('blob');

      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      const blobUrl = URL.createObjectURL(pdfBlob);
      const dataHoje = new Date().toISOString().slice(0, 10);

      setPdfUrl(blobUrl);
      setNomePdfGerado(`Relatorio_ObraVoz_${dataHoje}.pdf`);

      limparFormulario();
      setStatus('✅ PDF Gerado com Sucesso!');
    } catch (err) {
      console.error('Erro no PDF:', err);
      setStatus('❌ Erro no PDF');
    }
  };

  return (
    <div className="container">
      <main className="content">
        <div style={{ textAlign: 'center', margin: '20px 0' }}>
          <h2
            style={{
              color: 'var(--blue-light)',
              fontSize: '1.5rem',
              fontWeight: 'bold'
            }}
          >
            Relatório do dia
          </h2>
          <p style={{ color: '#888', fontSize: '0.9rem', marginTop: '4px' }}>
            Descreva as atividades realizadas
          </p>
          <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '2px' }}>
            {status} | {clima}
          </p>
        </div>

        <div className="card">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Relate o trabalho de hoje..."
            className="textarea"
          />

          <div className="acoes">
            <button
              type="button"
              onClick={alternarGravacao}
              className={`icon-btn btn-mic ${gravando ? 'recording' : ''}`}
              title="Gravar por voz"
            >
              <FaMicrophone />
            </button>

            <label className="icon-btn btn-cam" title="Tirar foto">
              <FaCamera />
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFoto}
                hidden
              />
            </label>

            <label className="icon-btn btn-clip" title="Anexar foto">
              <FaPaperclip />
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFoto}
                hidden
              />
            </label>
          </div>

          {fotos.length > 0 && (
            <div className="galeria-preview">
              {fotos.map((f, i) => (
                <div key={i} className="foto-item">
                  <img src={f} alt="foto da obra" />
                  <button
                    type="button"
                    className="btn-remover-foto"
                    onClick={() => removerFoto(i)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ marginTop: '20px' }}>
          <div className="seletor-medicao-header">
            <h3>Medições:</h3>
            <div className="header-medicao-acoes">
              <button
                type="button"
                onClick={adicionarLinhaMedicao}
                className="btn-add-icon"
                title="Adicionar Linha"
              >
                <FaPlus />
              </button>
              <select
                value={tipoMedicaoGlobal}
                onChange={(e) => setTipoMedicaoGlobal(e.target.value)}
                className="select-tipo-medicao"
              >
                <option value="cofragem">📐 Cofragem (m²)</option>
                <option value="betao">🧱 Betão (m³)</option>
              </select>
            </div>
          </div>

          {medicoes.map((item) => (
            <div
              key={item.id}
              className="row-inputs"
              style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'center',
                marginBottom: '8px'
              }}
            >
              <select
                className="select-elemento"
                value={item.tipo || 'cofragem'}
                onChange={(e) => atualizarMedicao(item.id, 'tipo', e.target.value)}
                style={{ flex: '0.8' }}
              >
                <option value="cofragem">Cofragem</option>
                <option value="betao">Betão</option>
              </select>

              <select
                className="select-elemento"
                value={item.nome}
                onChange={(e) => atualizarMedicao(item.id, 'nome', e.target.value)}
                style={{ flex: '1' }}
              >
                <option value="Pilar">Pilar</option>
                <option value="Parede">Parede</option>
                <option value="Escada">Escada</option>
                <option value="Sapata">Sapata</option>
                <option value="Laje">Laje</option>
                <option value="Caixa de Elevador">Caixa de Elevador</option>
                <option value="Outro">Outro</option>
              </select>

              <input
                type="number"
                placeholder="Qtd"
                title="Quantidade"
                value={item.quantidade}
                min="1"
                onChange={(e) => atualizarMedicao(item.id, 'quantidade', e.target.value)}
                style={{ width: '50px' }}
              />

              <input
                type="number"
                placeholder="L"
                title="Largura"
                value={item.largura}
                onChange={(e) => atualizarMedicao(item.id, 'largura', e.target.value)}
                style={{ width: '50px' }}
              />

              <input
                type="number"
                placeholder="A"
                title="Altura"
                value={item.altura}
                onChange={(e) => atualizarMedicao(item.id, 'altura', e.target.value)}
                style={{ width: '50px' }}
              />

              <input
                type="number"
                placeholder="C"
                title="Comprimento"
                value={item.comprimento}
                onChange={(e) => atualizarMedicao(item.id, 'comprimento', e.target.value)}
                style={{ width: '50px' }}
              />

              <button
                type="button"
                className="btn-delete"
                onClick={() => removerLinhaMedicao(item.id)}
                title="Apagar Linha"
              >
                <FaTrash size={14} />
              </button>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '20px' }}>
          <button
            type="button"
            className="btn-finalizar"
            onClick={gerarPDF}
            style={{ width: '100%', marginBottom: '10px' }}
          >
            <FaRegFilePdf style={{ marginRight: '8px' }} /> Gerar Relatório PDF
          </button>

          <button
            type="button"
            onClick={logout}
            className="btn-sair"
            style={{ width: '100%' }}
          >
            <FaSignOutAlt style={{ marginRight: '5px' }} /> Sair da Conta
          </button>
        </div>
      </main>

      {pdfUrl && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999,
            padding: '20px'
          }}
        >
          <div
            style={{
              backgroundColor: '#1e1e1e',
              width: '100%',
              maxWidth: '850px',
              height: '90vh',
              borderRadius: '12px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
              border: '1px solid #333'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '15px 20px',
                backgroundColor: '#252526',
                borderBottom: '1px solid #333',
                color: '#fff'
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                📄 Visualizar Relatório PDF
              </h3>
              <div style={{ display: 'flex', gap: '10px' }}>
                <a
                  href={pdfUrl}
                  download={nomePdfGerado}
                  style={{
                    backgroundColor: '#0066cc',
                    color: '#fff',
                    border: 'none',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.85rem'
                  }}
                >
                  <FaDownload /> Baixar
                </a>
                <button
                  type="button"
                  onClick={() => setPdfUrl(null)}
                  style={{
                    backgroundColor: '#d9534f',
                    color: '#fff',
                    border: 'none',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.85rem'
                  }}
                >
                  <FaTimes /> Fechar
                </button>
              </div>
            </div>

            <div style={{ flex: 1, backgroundColor: '#525659', padding: '10px' }}>
              <iframe
                src={pdfUrl}
                title="Visualizador de PDF"
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  borderRadius: '4px'
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MainContent;
