import React, { useEffect } from 'react';

export function PdfModalPreview({ pdfUrl, nomeArquivo, onClose }) {
  useEffect(() => {
    if (!pdfUrl) return;
    return () => {
      URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  if (!pdfUrl) return null;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  const handleBaixarOuImprimir = () => {
    if (isIOS) {
      // No iOS/iPadOS, abre o visualizador nativo onde o botão de partilhar/imprimir/guardar aparece
      window.open(pdfUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = nomeArquivo || 'relatorio-rdo.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '820px',
          height: '86vh',
          backgroundColor: '#1E1E1E',
          border: '1px solid #333',
          borderRadius: '12px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)'
        }}
      >
        {/* Barra superior da janela flutuante */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '12px 16px',
            backgroundColor: '#121212',
            borderBottom: '1px solid #333',
            flexWrap: 'wrap'
          }}
        >
          <span style={{ color: '#fff', fontWeight: 600, fontSize: '0.95rem' }}>
            📄 {nomeArquivo || 'Pré-visualização do PDF'}
          </span>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={handleBaixarOuImprimir}
              style={{
                backgroundColor: '#2AA1C0',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 14px',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              {isIOS ? '📤 Abrir / Imprimir' : '⬇️ Baixar PDF'}
            </button>

            <button
              type="button"
              onClick={onClose}
              style={{
                backgroundColor: '#2c2c2c',
                color: '#fff',
                border: '1px solid #444',
                borderRadius: '8px',
                padding: '8px 14px',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              ✕ Fechar
            </button>
          </div>
        </div>

        {/* Corpo da janela flutuante */}
        <div style={{ flex: 1, backgroundColor: '#171717', position: 'relative' }}>
          {isIOS ? (
            <div
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px',
                textAlign: 'center',
                color: '#ddd',
                gap: '12px'
              }}
            >
              <p style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#fff' }}>
                PDF gerado e pronto para conferência
              </p>
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#aaa', maxWidth: '420px' }}>
                No iPad/iOS, toque em <strong>Abrir / Imprimir</strong> para visualizar, imprimir ou guardar em Ficheiros sem sair do fluxo do diário.
              </p>
              <button
                type="button"
                onClick={handleBaixarOuImprimir}
                style={{
                  marginTop: '6px',
                  backgroundColor: '#2AA1C0',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 18px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                📤 Abrir / Imprimir PDF
              </button>
            </div>
          ) : (
            <iframe
              src={pdfUrl}
              title="Pré-visualização do RDO"
              style={{ width: '100%', height: '100%', border: 'none' }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
