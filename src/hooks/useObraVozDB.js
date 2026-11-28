// src/hooks/useObraVozDB.js
import { useLiveQuery } from 'dexie-react-hooks';
import { db, generateUUID } from '../db/db';
import { sincronizarComNuvem } from '../services/syncService';

export function useObraVozDB() {
  const obras = useLiveQuery(() => db.obras.toArray(), []);

  const diariosPendentes = useLiveQuery(async () => {
    const todos = await db.diarios_obra.toArray();
    return todos.filter(
      (d) =>
        d.sync_status === 'pending' ||
        d.sync_status === false ||
        (!d.sync_status && d.synced !== 1)
    );
  }, []);

  /**
   * Salva um novo Diário de Obra offline no IndexedDB
   */
  const salvarDiarioOffline = async (dadosDiario) => {
    const novoId = dadosDiario.id || generateUUID();
    const agora = new Date().toISOString();

    const registro = {
      id: novoId,
      obra_id: dadosDiario.obra_id || 'geral',
      user_id: dadosDiario.user_id || null,
      data_relatorio: dadosDiario.data_relatorio || agora.split('T')[0],
      setor_pavimento: dadosDiario.setor_pavimento || '',
      clima_manha: dadosDiario.clima_manha || 'sol',
      clima_tarde: dadosDiario.clima_tarde || 'sol',
      efetivo_total: dadosDiario.efetivo_total || 0,
      colaboradores_nomes: dadosDiario.colaboradores_nomes || [],
      relato_atividades: dadosDiario.relato_atividades || '',
      ocorrencias: dadosDiario.ocorrencias || '',
      observacoes: dadosDiario.observacoes || '',
      recomendacoes: dadosDiario.recomendacoes || '',
      synced: 0,
      sync_status: 'pending',
      criado_em: agora,
      atualizado_em: agora,
    };

    await db.diarios_obra.put(registro);

    if (dadosDiario.transcricao_bruta || dadosDiario.audio_blob) {
      await db.midias_audio.put({
        id: generateUUID(),
        diario_id: novoId,
        transcricao_bruta: dadosDiario.transcricao_bruta || '',
        audio_blob: dadosDiario.audio_blob || null,
        mime_type: dadosDiario.audio_blob?.type || 'audio/webm',
        tamanho_bytes: dadosDiario.audio_blob?.size || 0,
        synced: 0,
        sync_status: 'pending',
        criado_em: agora,
      });
    }

    return novoId;
  };

  /**
   * Sincroniza obras e diários pendentes diretamente com o Neon via syncService
   */
  const sincronizarComNeon = async () => {
    try {
      const todosOsDiarios = await db.diarios_obra.toArray();
      const pendentes = todosOsDiarios.filter(
        (d) =>
          d.sync_status === 'pending' ||
          d.sync_status === false ||
          (!d.sync_status && d.synced !== 1)
      );

      if (!pendentes || pendentes.length === 0) {
        return {
          success: true,
          syncedCount: 0,
          mensagem: 'Nenhum registo pendente encontrado para sincronizar.',
        };
      }

      const resultado = await sincronizarComNuvem(db);

      if (!resultado?.success) {
        return {
          success: false,
          syncedCount: 0,
          error: resultado?.error || resultado?.reason || 'Falha na sincronização com o Neon.',
        };
      }

      const idsPendentes = new Set(pendentes.map((p) => p.id));
      const agora = new Date().toISOString();

      for (const id of idsPendentes) {
        await db.diarios_obra.update(id, {
          synced: 1,
          sync_status: 'synced',
          atualizado_em: agora,
        });
      }

      try {
        const local = JSON.parse(localStorage.getItem('obravoz_diarios_offline') || '[]');
        const novoLocal = local.map((d) =>
          idsPendentes.has(d.id) ? { ...d, synced: 1, sync_status: 'synced' } : d
        );
        localStorage.setItem('obravoz_diarios_offline', JSON.stringify(novoLocal));
      } catch (storageErr) {
        console.warn('Não foi possível atualizar cache local:', storageErr);
      }

      const enviados = resultado.syncedCount ?? pendentes.length;
      return {
        success: true,
        syncedCount: enviados,
        mensagem:
          enviados > 0
            ? `Sincronização concluída (${enviados} registos).`
            : 'Nenhum registo foi alterado.',
      };
    } catch (erro) {
      console.error('Erro crítico na sincronização:', erro);
      return {
        success: false,
        syncedCount: 0,
        error: erro?.message || 'Erro crítico na sincronização.',
      };
    }
  };

  return {
    obras,
    diariosPendentes,
    salvarDiarioOffline,
    sincronizarComNeon,
  };
}

export default useObraVozDB;
