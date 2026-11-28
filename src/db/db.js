import Dexie from 'dexie';

export const db = new Dexie('ObraVozDB');

db.version(1).stores({
  obras: 'id, nome_obra, status, atualizado_em, synced, sync_status',
  diarios_obra: 'id, obra_id, data_relatorio, criado_em, synced, sync_status',
  midias_audio: 'id, diario_id, criado_em, synced, sync_status',
  medicoes: 'id, diario_id, obra_id, tipo, criado_em, synced, sync_status',
  fotos: 'id, diario_id, criado_em, synced, sync_status',
  usuarios: 'id, &email, permissao, synced'
});

/**
 * Função utilitária para gerar UUID v4 no frontend
 */
export function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
