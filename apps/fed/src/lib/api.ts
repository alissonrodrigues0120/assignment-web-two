const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public detalhes?: unknown
  ) {
    super(message);
  }
}

export const sessao = {
  token: () => localStorage.getItem('caps_token'),
  salvar: (token: string) => localStorage.setItem('caps_token', token),
  limpar: () => localStorage.removeItem('caps_token'),
};

async function req<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const token = sessao.token();
  const res = await fetch(`${BASE}${caminho}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const corpo = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401) sessao.limpar();
    throw new ApiError(
      res.status,
      corpo?.erro ?? 'Erro ao falar com o servidor',
      corpo?.detalhes ?? corpo?.campos
    );
  }
  return corpo as T;
}

export interface Profissional {
  id: string;
  nome: string;
  perfil: string;
  funcao: string;
}

// Use no formulário de login: POST /auth/login e guarda o token.
export async function login(email: string, senha: string) {
  const r = await req<{ token: string; profissional: Profissional }>(
    '/auth/login',
    { method: 'POST', body: JSON.stringify({ email, senha }) }
  );
  sessao.salvar(r.token);
  return r.profissional;
}

// ---------------------------------------------------------------------------
// Profissionais (não existe cadastro público: só o admin cria contas)
// ---------------------------------------------------------------------------

export type PerfilAcesso = 'recepcao' | 'tecnico' | 'coordenacao' | 'admin';

export interface Funcao {
  id: number;
  nome: string;
  atende: boolean;
}

export interface ProfissionalLista {
  id: string;
  nome: string;
  perfilAcesso: PerfilAcesso;
  funcao: Funcao;
}

// GET /auth/me: quem está logado (usado para saber se é admin).
export const buscarMe = () =>
  req<{
    id: string;
    nome: string;
    email: string;
    perfilAcesso: PerfilAcesso;
    ativo: boolean;
    funcao: { nome: string };
  }>('/auth/me');

// GET /profissionais: lista os ativos.
export const listarProfissionais = () =>
  req<ProfissionalLista[]>('/profissionais');

// Não há rota só de funções no back: tiramos a lista dos profissionais existentes.
// Uma função que ainda não tem ninguém não aparece aqui.
export async function listarFuncoes(): Promise<Funcao[]> {
  const profissionais = await listarProfissionais();
  const mapa = new Map<number, Funcao>();
  for (const p of profissionais) mapa.set(p.funcao.id, p.funcao);
  return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

// POST /profissionais (exige perfil admin).
export const criarProfissional = (dados: {
  nome: string;
  email: string;
  senha: string;
  funcaoId: number;
  perfilAcesso: PerfilAcesso;
  registroConselho?: string; // CRP / CRM
  cns?: string; // 15 dígitos
}) =>
  req<{
    id: string;
    nome: string;
    email: string;
    perfilAcesso: PerfilAcesso;
    funcao: { nome: string };
  }>('/profissionais', {
    method: 'POST',
    body: JSON.stringify(dados),
  });

export interface Origem {
  id: number;
  nome: string;
  exigeDocumento: boolean;
}

export const listarOrigens = () =>
  req<Origem[]>('/pacientes/origens-encaminhamento');

export interface PacienteCriado {
  id: string;
  numeroProntuario: string;
  nome: string;
}

export const registrarAcolhimento = (dados: Record<string, unknown>) =>
  req<PacienteCriado>('/pacientes/acolhimento', {
    method: 'POST',
    body: JSON.stringify(dados),
  });

export interface PacienteCard {
  id: string;
  nome: string;
  numeroProntuario: string;
  dataNascimento?: string | null;
  criadoEm?: string;
  situacao?: string | null; // crise | atencao | estavel (vem de /pacientes/resumo)
  proximoAtendimento?: string | null; // vem de /agendamentos (agendado ou confirmado)
  // Ainda sem rota na API: fica vazio até o CAF ser ligado.
  cafStatus?: string | null; // retirado | nao_retirado | em_falta | sem_medicacao
}

// ---------------------------------------------------------------------------
// Agendamentos
// ---------------------------------------------------------------------------

export type StatusAgendamento =
  | 'agendado'
  | 'confirmado'
  | 'realizado'
  | 'faltou'
  | 'remarcado'
  | 'cancelado';

export type CanalContato = 'ligacao' | 'whatsapp' | 'agente_saude' | 'presencial';

export interface Agendamento {
  id: string; // BigInt do back chega como string
  dataHora: string;
  status: StatusAgendamento;
  motivoFalta?: string | null;
  contatadoEm?: string | null;
  canalContato?: CanalContato | null;
  paciente: { id: string; nome: string; numeroProntuario: string };
  profissional: { id: string; nome: string };
  tipo: { id: number; nome: string; duracaoMin: number };
}

export interface FiltrosAgendamento {
  pacienteId?: string;
  profissionalId?: string;
  status?: StatusAgendamento;
  dataInicio?: string; // ISO
  dataFim?: string; // ISO
  take?: number;
  skip?: number;
}

export function listarAgendamentos(filtros: FiltrosAgendamento = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(filtros)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const query = qs.toString();
  return req<{ agendamentos: Agendamento[]; total: number }>(
    `/agendamentos${query ? `?${query}` : ''}`
  );
}

export const buscarAgendamento = (id: string) =>
  req<Agendamento>(`/agendamentos/${id}`);

export const criarAgendamento = (dados: {
  pacienteId: string;
  profissionalId: string;
  tipoId: number;
  dataHora: string; // ISO
}) =>
  req<Agendamento>('/agendamentos', {
    method: 'POST',
    body: JSON.stringify(dados),
  });

export const atualizarStatusAgendamento = (
  id: string,
  dados: {
    status: StatusAgendamento;
    motivoFalta?: string;
    contatadoEm?: string;
    canalContato?: CanalContato;
  }
) =>
  req<Agendamento>(`/agendamentos/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(dados),
  });

// Mapa pacienteId -> data do próximo atendimento.
// O back aceita um status por vez, então são duas chamadas.
export async function carregarProximosAtendimentos() {
  const dataInicio = new Date().toISOString();
  const [a, c] = await Promise.all([
    listarAgendamentos({ status: 'agendado', dataInicio, take: 100 }),
    listarAgendamentos({ status: 'confirmado', dataInicio, take: 100 }),
  ]);

  const proximos = new Map<string, string>();
  for (const ag of [...a.agendamentos, ...c.agendamentos]) {
    const atual = proximos.get(ag.paciente.id);
    if (!atual || ag.dataHora < atual) proximos.set(ag.paciente.id, ag.dataHora);
  }
  return proximos;
}

// Lista simples de pacientes (para selects).
export const listarPacientes = () => req<PacienteCard[]>('/pacientes?take=100');

// Junta a lista de pacientes com a situação atual (view de resumo)
// e com o próximo atendimento (agenda).
export async function carregarPacientes(): Promise<PacienteCard[]> {
  const [lista, resumo, proximos] = await Promise.all([
    req<PacienteCard[]>('/pacientes?take=100'),
    req<Record<string, unknown>[]>('/pacientes/resumo').catch(() => []),
    carregarProximosAtendimentos().catch(() => new Map<string, string>()),
  ]);

  const situacoes = new Map<string, string>();
  for (const r of resumo) {
    const s = r.situacaoAtual;
    if (typeof s !== 'string') continue;
    const chave = r.id ?? r.pacienteId;
    if (chave != null) situacoes.set(`id:${chave}`, s);
    if (typeof r.nome === 'string') situacoes.set(`nome:${r.nome}`, s);
  }

  return lista.map((p) => ({
    ...p,
    situacao: situacoes.get(`id:${p.id}`) ?? situacoes.get(`nome:${p.nome}`) ?? null,
    proximoAtendimento: proximos.get(p.id) ?? null,
  }));
}