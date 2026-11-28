// src/db/schema.ts
import { db, generateUUID } from './db';

export interface LinhaMedicao {
  id: number | string;
  tipo: 'cofragem' | 'betao';
  nome: string;
  quantidade: number;
  largura: number | string;
  altura: number | string;
  comprimento: number | string;
}

export interface FotoRegistro {
  id: string;
  diario_id: string;
  blob?: Blob;
  dataUrl?: string;
  criado_em: string;
  synced: number;
  sync_status: 'pending' | 'synced' | 'error';
}

export interface DiarioObra {
  id: string;
  obra_id: string;
  user_id?: string | null;
  data_relatorio: string;
  setor_pavimento?: string;
  clima_manha?: string;
  clima_tarde?: string;
  efetivo_total?: number;
  colaboradores_nomes?: string[];
  relato_atividades: string;
  ocorrencias?: string;
  observacoes?: string;
  recomendacoes?: string;
  synced: number;
  sync_status: 'pending' | 'synced' | 'error';
  criado_em: string;
  atualizado_em: string;
}

export interface UsuarioAutorizado {
  id: string;
  nome: string;
  email: string;
  permissao: 'leitor' | 'editor' | 'admin';
  criado_em?: string;
}

export { db, generateUUID };
