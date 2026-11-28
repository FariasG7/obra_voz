// src/components/Navbar.jsx
import React, { useState, useEffect } from 'react';
import { db } from '../db/db';
import { sincronizarComNuvem } from '../services/syncService';

export function Navbar({ paginaAtual, setPaginaAtual, obraSelecionada, onLogout }) {
  const [climaLocal, setClimaLocal] = useState('A carregar clima...');
  const [loading, setLoading] = useState(false);
  const [feedbackSync, setFeedbackSync] = useState('');

  const buscarClima = (lat, lon) => {
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
    )
      .then((res) => res.json())
      .then((data) => {
        if (data && data.current_weather) {
          const temp = Math.round(data.current_weather.temperature);
          const wmoCode = data.current_weather.weathercode;

          let condicao = 'Bom tempo';
          if (wmoCode >= 1 && wmoCode <= 3) condicao = 'Parcialmente nublado';
          else if (wmoCode >= 51 && wmoCode <= 67) condicao = 'Chuva';
          else if (wmoCode >= 95) condicao = 'Trovoada';

          setClimaLocal(`${condicao}, ${temp}°C`);
        }
      })
      .catch(() => {
        setClimaLocal('Algarve, 19°C (Sol)');
      });
  };

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          buscarClima(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          console.warn('Geolocalização pendente ou negada:', error);
          setClimaLocal('Algarve, 19°C (Sol)');
        },
        { timeout: 8000 }
      );
    } else {
      setClimaLocal('Algarve, 19°C');
    }
  }, []);

  const handleSincronizar = async () => {
    if (loading) return;
    setLoading(true);
    setFeedbackSync('');

    try {
      const res = await sincronizarComNuvem(db);
      if (res?.success) {
        const msg = res.mensagem || '✅ Sincronização concluída.';
        setFeedbackSync(msg);
      } else {
        setFeedbackSync(
          `⚠️ Sem sincronização: ${res?.error || res?.reason || 'verifique a ligação'}`
        );
      }
    } catch (err) {
      console.error('Erro na sincronização:', err);
      setFeedbackSync(`❌ Falha ao sincronizar: ${err.message}`);
    } finally {
      setLoading(false);
      setTimeout(() => setFeedbackSync(''), 4000);
    }
  };

  return (
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 20px',
        background: '#181818',
        borderBottom: '1px solid #333',
        width: '100%',
        boxSizing: 'border-box',
        flexWrap: 'wrap',
        gap: '10px'
      }}
    >
      {/* Lado Esquerdo: Logótipo + Clima + Obra (se selecionada) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '1.2rem' }}>🏗️</span>
          <span style={{ color: '#fff', fontWeight: 'bold', fontSize: '1.1rem' }}>
            Obra
          </span>
          <span style={{ color: '#2AA1C0', fontWeight: 'bold', fontSize: '1.1rem' }}>
            Voz
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: '#222',
            padding: '6px 14px',
            borderRadius: '8px',
            border: '1px solid #444'
          }}
        >
          <span
            style={{
              color: '#48dbfb',
              fontWeight: '500',
              fontSize: '0.85rem',
              whiteSpace: 'nowrap'
            }}
          >
            🌤️ {climaLocal}
          </span>

          {obraSelecionada && obraSelecionada !== 'geral' && (
            <>
              <span style={{ color: '#666' }}>|</span>
              <span style={{ color: '#ddd', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                📍 <strong>{obraSelecionada}</strong>
              </span>
            </>
          )}
        </div>

        {feedbackSync && (
          <span style={{ color: '#ddd', fontSize: '0.82rem' }}>{feedbackSync}</span>
        )}
      </div>

      {/* Lado Direito: Menu de Navegação */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`obra-nav-btn ${paginaAtual === 'selecao' ? 'ativo' : ''}`}
          onClick={() => setPaginaAtual('selecao')}
        >
          Turno / Obra
        </button>
        <button
          type="button"
          className={`obra-nav-btn ${paginaAtual === 'relatos' ? 'ativo' : ''}`}
          onClick={() => setPaginaAtual('relatos')}
        >
          Relatos (Diário)
        </button>
        <button
          type="button"
          className={`obra-nav-btn ${paginaAtual === 'historico' ? 'ativo' : ''}`}
          onClick={() => setPaginaAtual('historico')}
        >
          Histórico
        </button>
        <button
          type="button"
          className={`obra-nav-btn ${paginaAtual === 'perfil' ? 'ativo' : ''}`}
          onClick={() => setPaginaAtual('perfil')}
        >
          Perfil
        </button>

        <button
          type="button"
          className="obra-sync-btn"
          onClick={handleSincronizar}
          disabled={loading}
          title="Sincronizar registos pendentes com a nuvem"
        >
          {loading ? 'A sync...' : '🔄 Sync'}
        </button>

        <button
          type="button"
          className="obra-nav-btn obra-btn-sair"
          onClick={onLogout}
          title="Encerrar sessão"
        >
          Sair
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
