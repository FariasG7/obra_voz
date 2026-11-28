// src/App.jsx
import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import Login from './components/Login';
import CadastroUsuario from './pages/CadastroUsuario';
import Navbar from './components/Navbar';
import SelecaoObraPage from './pages/SelecaoObraPage';
import NovoDiarioScreen from './screens/NovoDiarioScreen';
import HistoricoDiariosScreen from './pages/HistoricoDiariosScreen';
import PerfilGestaoPage from './pages/PerfilGestaoPage';

export default function App() {
  const { user, loading, logout } = useAuth();

  const [sessaoAtiva, setSessaoAtiva] = useState(() => {
    try {
      const salvo = localStorage.getItem('obravoz_sessao_ativa');
      return salvo ? JSON.parse(salvo) : null;
    } catch {
      return null;
    }
  });

  const [paginaAtual, setPaginaAtual] = useState(() => {
    return localStorage.getItem('obravoz_sessao_ativa') ? 'relatos' : 'selecao';
  });

  const [rotaAuth, setRotaAuth] = useState('login');

  if (loading) {
    return (
      <div
        style={{
          backgroundColor: '#121212',
          color: '#fff',
          height: '100vh',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        <p>A carregar ObraVoz...</p>
      </div>
    );
  }

  if (!user) {
    if (rotaAuth === 'cadastro') {
      return <CadastroUsuario onVoltarLogin={() => setRotaAuth('login')} />;
    }
    return <Login onIrParaCadastro={() => setRotaAuth('cadastro')} />;
  }

  const handleSessaoIniciada = (dados) => {
    setSessaoAtiva(dados);
    try {
      localStorage.setItem('obravoz_sessao_ativa', JSON.stringify(dados));
    } catch (err) {
      console.warn('Não foi possível guardar sessão ativa:', err);
    }
    setPaginaAtual('relatos');
  };

  const handleDiarioSalvoComSucesso = (dadosDiario) => {
    console.log('Diário guardado com sucesso:', dadosDiario);
  };

  const handleTerminarSessao = () => {
    localStorage.removeItem('obravoz_sessao_ativa');
    setSessaoAtiva(null);
    setPaginaAtual('selecao');
    logout();
  };

  return (
    <div className="app-root-container">
      <Navbar
        paginaAtual={paginaAtual}
        setPaginaAtual={setPaginaAtual}
        obraSelecionada={sessaoAtiva?.obraNome || sessaoAtiva?.obraId || null}
        onLogout={handleTerminarSessao}
      />

      <main className="app-main-content" style={{ padding: '20px' }}>
        {paginaAtual === 'selecao' && (
          <SelecaoObraPage onSessaoIniciada={handleSessaoIniciada} />
        )}

        {paginaAtual === 'relatos' && (
          <NovoDiarioScreen
            obraId={sessaoAtiva?.obraId || 'geral'}
            userId={user?.id || null}
            dadosTurno={sessaoAtiva}
            onDiarioSalvo={handleDiarioSalvoComSucesso}
          />
        )}

        {paginaAtual === 'historico' && (
          <HistoricoDiariosScreen
            onSelecionarDiario={(diario) => {
              console.log('Diário selecionado:', diario);
            }}
          />
        )}

        {paginaAtual === 'perfil' && <PerfilGestaoPage />}
      </main>
    </div>
  );
}
