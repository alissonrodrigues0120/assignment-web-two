import type { Agendamento, NovoAgendamento, StatusAgendamento } from '../compartilhado/types';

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

export interface Profissional {
  id: string;
  nome: string;
  perfil: string;
  funcao: string;
}

export const sessao = {
  token: () => localStorage.getItem('caps_token'),
  salvar: (token: string) => localStorage.setItem('caps_token', token),
  salvarProfissional: (p: Profissional) =>
    localStorage.setItem('caps_profissional', JSON.stringify(p)),
  profissional: (): Profissional | null => {
    const raw = localStorage.getItem('caps_profissional');
    return raw ? (JSON.parse(raw) as Profissional) : null;
  },
  limpar: () => {
    localStorage.removeItem('caps_token');
    localStorage.removeItem('caps_profissional');
  },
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
    if (res.status === 401) {
      sessao.limpar();
      window.dispatchEvent(new Event('caps:sessao-expirada'));
    }
    throw new ApiError(
      res.status,
      corpo?.erro ?? 'Erro ao falar com o servidor',
      corpo?.detalhes ?? corpo?.campos
    );
  }
  return corpo as T;
}

// Use no formulário de login: POST /auth/login e guarda o token.
export async function login(email: string, senha: string) {
  const r = await req<{ token: string; profissional: Profissional }>(
    '/auth/login',
    { method: 'POST', body: JSON.stringify({ email, senha }) }
  );
  sessao.salvar(r.token);
  sessao.salvarProfissional(r.profissional);
  return r.profissional;
}

export const buscarPerfil = () => req<Profissional>('/auth/me');

export interface PacienteDetalhe {
  id: string;
  numeroProntuario: string;
  nome: string;
  nomeSocial?: string | null;
  dataNascimento?: string | null;
  cns?: string | null;
  cpf?: string | null;
  filiacao?: string | null;
  identidadeGenero?: string | null;
  identidadeGeneroDescricao?: string | null;
  etniaCor?: string | null;
  endereco?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
  telefone?: string | null;
  escolaridadeNivel?: string | null;
  escolaridadeSituacao?: string | null;
  estadoCivil?: string | null;
  conjuge?: string | null;
  temFilhos?: boolean | null;
  qtdFilhos?: number | null;
  gestacoes?: number | null;
  partos?: number | null;
  abortos?: number | null;
  profissao?: string | null;
  situacaoOcupacional?: string | null;
  rendaFamiliar?: string | number | null;
  resideCom?: string | null;
  idExternoPrefeitura?: string | null;
  responsaveis?: Array<{
    id?: string;
    nome: string;
    parentesco?: string | null;
    telefone?: string | null;
    principal: boolean;
  }>;
  outrasRendas?: Array<{
    id?: string;
    tipo: string;
    descricao?: string | null;
  }>;
  historicoCrises?: Array<{
    id: string;
    dataCrise?: string | null;
    descricao: string;
    houveInternacao?: boolean | null;
  }>;
  historicoFamiliar?: Array<{
    id: string;
    parentesco?: string | null;
    descricao: string;
  }>;
  admissoes: Array<{
    id?: string;
    origemId?: number;
    dataAdmissao?: string | null;
    encaminhamentoDoc?: string | null;
    queixaPrincipal?: string | null;
    diagnostico?: string | null;
    comorbidades?: string | null;
    origem: { nome: string };
  }>;
  /** As 5 avaliações mais recentes, da mais nova para a mais antiga. */
  situacoes: Array<{
    id?: string;
    estado: string;
    dataAvaliacao: string;
    justificativa?: string | null;
    retornoSugeridoEm?: string | null;
  }>;
  pts: Array<{
    objetivos?: string | null;
    equipe: Array<{ profissional: { id: string; nome: string } }>;
  }>;
  medicamentos: Array<{
    id?: string;
    medicamentoId?: string;
    posologia?: string | null;
    dataInicio?: string | null;
    dataFim?: string | null;
    ativo?: boolean;
    medicamento: {
      nome: string;
      concentracao?: string | null;
      forma?: string | null;
    };
  }>;
  agendamentos: Array<{
    id: string;
    dataHora: string;
    status: string;
  }>;
}

export const buscarPaciente = (id: string) =>
  req<PacienteDetalhe>(`/pacientes/${id}`);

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

export const atualizarPaciente = (id: string, dados: Record<string, unknown>) =>
  req<PacienteCriado>(`/pacientes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(dados),
  });

export interface PacienteCard {
  id: string;
  nome: string;
  numeroProntuario: string;
  dataNascimento?: string | null;
  criadoEm?: string;
  situacao?: string | null; // situação é pode ser setada como: crise | atencao | estavel (vem de /pacientes/resumo)
  proximoAtendimento?: string | null;
  cafStatus?: string | null; // essa informação tá aqui mas não tem sistema do CAF só pra deixar claro! 
  // cafStatus pode ser setado como: retirado | nao_retirado | em_falta | sem_medicacao
}

export async function carregarPacientes(): Promise<PacienteCard[]> {
  const [lista, resumo] = await Promise.all([
    req<PacienteCard[]>('/pacientes?take=100'),
    req<Record<string, unknown>[]>('/pacientes/resumo').catch(() => []),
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
  }));
}
/* ------------------------------------------------------------------ */
/* Profissionais e escala                                              */
/* ------------------------------------------------------------------ */

const query = (params: Record<string, string | number | boolean | undefined>) => {
  const q = new URLSearchParams();
  for (const [chave, valor] of Object.entries(params)) {
    if (valor !== undefined && valor !== '') q.set(chave, String(valor));
  }
  const texto = q.toString();
  return texto ? `?${texto}` : '';
};

/** Turno da escala semanal. diaSemana: 0 = domingo ... 6 = sábado; horas "HH:MM". */
export interface TurnoEscala {
  diaSemana: number;
  inicio: string;
  fim: string;
}

export type PerfilAcesso = 'recepcao' | 'tecnico' | 'coordenacao' | 'admin';

export interface ProfissionalCadastro {
  id: string;
  nome: string;
  email: string | null;
  perfilAcesso: PerfilAcesso;
  registroConselho: string | null;
  cns: string | null;
  ativo: boolean;
  funcao: { id: number; nome: string; atende: boolean };
  turnos: TurnoEscala[];
}

export interface FuncaoProfissional {
  id: number;
  nome: string;
  atende: boolean;
}

export const listarProfissionais = (filtros: { atende?: boolean; inativos?: boolean } = {}) =>
  req<ProfissionalCadastro[]>(`/profissionais${query(filtros)}`);

export const listarFuncoes = () => req<FuncaoProfissional[]>('/profissionais/funcoes');

export interface DadosProfissional {
  nome?: string;
  email?: string;
  senha?: string;
  funcaoId?: number;
  perfilAcesso?: PerfilAcesso;
  registroConselho?: string | null;
  ativo?: boolean;
}

export const cadastrarProfissional = (dados: DadosProfissional) =>
  req<{ id: string; nome: string }>('/profissionais', {
    method: 'POST',
    body: JSON.stringify(dados),
  });

export const atualizarProfissional = (id: string, dados: DadosProfissional) =>
  req<ProfissionalCadastro>(`/profissionais/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(dados),
  });

export const definirEscala = (id: string, turnos: TurnoEscala[]) =>
  req<ProfissionalCadastro>(`/profissionais/${id}/disponibilidades`, {
    method: 'PUT',
    body: JSON.stringify({ turnos }),
  });

/* ------------------------------------------------------------------ */
/* Agenda                                                              */
/* ------------------------------------------------------------------ */

export interface TipoAtendimentoApi {
  id: number;
  nome: string;
  duracaoMin: number;
  funcaoId: number | null; // null = qualquer função que atende
  funcao: { id: number; nome: string } | null;
}

export const listarTiposAtendimento = () => req<TipoAtendimentoApi[]>('/agendamentos/tipos');

export interface HorarioDisponivel {
  hora: string; // "HH:MM"
  dataHora: string; // ISO (UTC)
  profissionais: { id: string; nome: string; funcao: string; disponivel: boolean }[];
}

export interface GradeDoDia {
  data: string;
  intervaloMin: number;
  duracaoMin: number;
  horarios: HorarioDisponivel[];
}

/** Grade de um dia; com tipoId só entram profissionais compatíveis e a duração do tipo conta. */
export const buscarHorarios = (filtros: { data: string; tipoId?: number; profissionalId?: string }) =>
  req<GradeDoDia>(`/agendamentos/horarios${query(filtros)}`);

interface AgendamentoApi {
  id: string;
  pacienteId: string;
  profissionalId: string;
  tipoId: number;
  dataHora: string;
  status: StatusAgendamento;
  sala: string | null;
  observacao: string | null;
  paciente: { id: string; nome: string; numeroProntuario: string };
  profissional: { id: string; nome: string };
  tipo: { id: number; nome: string; duracaoMin: number };
}

const paraAgendamento = (a: AgendamentoApi): Agendamento => ({
  id: a.id,
  pacienteId: a.pacienteId,
  pacienteNome: a.paciente.nome,
  pacienteProntuario: a.paciente.numeroProntuario,
  dataHora: a.dataHora,
  profissionalId: a.profissionalId,
  profissional: a.profissional.nome,
  tipoId: a.tipoId,
  tipo: a.tipo.nome,
  duracaoMin: a.tipo.duracaoMin,
  sala: a.sala ?? '',
  obs: a.observacao ?? '',
  status: a.status,
});

/** Agendamentos entre duas datas (instantes ISO). */
export async function listarAgendamentos(filtros: { dataInicio: string; dataFim: string }) {
  const r = await req<{ agendamentos: AgendamentoApi[]; total: number }>(
    `/agendamentos${query({ ...filtros, take: 500 })}`
  );
  return r.agendamentos.map(paraAgendamento);
}

export async function criarAgendamento(dados: Omit<NovoAgendamento, 'remarcaDeId'>) {
  const criado = await req<AgendamentoApi>('/agendamentos', {
    method: 'POST',
    body: JSON.stringify({
      pacienteId: dados.pacienteId,
      profissionalId: dados.profissionalId,
      tipoId: dados.tipoId,
      dataHora: dados.dataHora,
      sala: dados.sala || undefined,
      observacao: dados.obs || undefined,
    }),
  });
  return paraAgendamento(criado);
}

export async function atualizarStatusAgendamento(id: string, status: StatusAgendamento) {
  const r = await req<AgendamentoApi>(`/agendamentos/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return paraAgendamento(r);
}

// ---------- Evoluções clínicas (folha de evolução) ----------
// Não há edição nem exclusão: uma evolução salva é permanente (prontuário).

export interface EvolucaoClinica {
  id: string;
  dataHora: string;
  evolucao: string;
  profissional: { id: string; nome: string };
  tipo: { id: number; nome: string };
  agendamento: { id: string; dataHora: string; status: StatusAgendamento } | null;
}

export interface NovaEvolucao {
  tipoId: number;
  evolucao: string;
  /** Vincula ao agendamento atendido; a API o marca como "realizado". */
  agendamentoId?: string;
}

export function listarEvolucoes(pacienteId: string, filtros: { take?: number; skip?: number } = {}) {
  return req<{ evolucoes: EvolucaoClinica[]; total: number }>(
    `/pacientes/${pacienteId}/evolucoes${query({ take: filtros.take ?? 100, skip: filtros.skip })}`
  );
}

export function registrarEvolucao(pacienteId: string, dados: NovaEvolucao) {
  return req<EvolucaoClinica>(`/pacientes/${pacienteId}/evolucoes`, {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

// ---------- Avaliação da equipe (situação do paciente) ----------

export type EstadoPaciente = 'estavel' | 'atencao' | 'crise';

export interface NovaAvaliacao {
  estado: EstadoPaciente;
  justificativa?: string;
  /** AAAA-MM-DD */
  retornoSugeridoEm?: string;
}

export interface AvaliacaoRegistrada {
  id: string;
  estado: EstadoPaciente;
  dataAvaliacao: string;
  justificativa: string | null;
  retornoSugeridoEm: string | null;
  profissional: { id: string; nome: string };
}

export function registrarAvaliacao(pacienteId: string, dados: NovaAvaliacao) {
  return req<AvaliacaoRegistrada>(`/pacientes/${pacienteId}/avaliacoes`, {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}
