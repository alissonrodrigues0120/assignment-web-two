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
  nomeSocial?: string | null;
  numeroProntuario: string;
  dataNascimento?: string | null;
  criadoEm?: string;
  situacao?: EstadoPaciente | null;
  // Ainda sem rota na API: ficam vazios até a agenda e o CAF serem ligados.
  proximoAtendimento?: string | null;
  cafStatus?: string | null; // retirado | nao_retirado | em_falta | sem_medicacao
}

export type EstadoPaciente = 'estavel' | 'atencao' | 'crise';

interface ResumoPaciente {
  pacienteId: string;
  situacaoAtual: EstadoPaciente | null;
}

export interface PacienteDetalhe {
  id: string;
  nome: string;
  nomeSocial: string | null;
  numeroProntuario: string;
  cns: string | null;
  cpf: string | null;
  dataNascimento: string | null;
  filiacao: string | null;
  identidadeGenero: string | null;
  etniaCor: string | null;
  endereco: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  telefone: string | null;
  responsaveis: {
    id: string;
    nome: string;
    parentesco: string | null;
    telefone: string | null;
    principal: boolean;
  }[];
  admissoes: {
    id: string;
    dataAdmissao: string;
    origem: { nome: string } | null;
    queixaPrincipal: string | null;
    diagnostico: string | null;
    comorbidades: string | null;
    observacoes: string | null;
  }[];
  situacoes: {
    id: string;
    estado: EstadoPaciente;
    dataAvaliacao: string;
    justificativa: string | null;
    retornoSugeridoEm: string | null;
  }[];
  pts: {
    id: string;
    dataInicio: string;
    objetivos: string | null;
    atualizacoes: {
      id: string;
      dataRegistro: string;
      descricao: string;
    }[];
  }[];
  medicamentos: {
    id: string;
    posologia: string | null;
    dataInicio: string | null;
    dataFim: string | null;
    ativo: boolean;
    medicamento: {
      nome: string;
      concentracao: string | null;
      forma: string | null;
    };
  }[];
}

async function buscarListaPacientes(): Promise<PacienteCard[]> {
  return req<PacienteCard[]>('/pacientes?take=100');
}

async function buscarResumoPacientes(): Promise<ResumoPaciente[]> {
  return req<ResumoPaciente[]>('/pacientes/resumo');
}

function combinarSituacoes(
  lista: PacienteCard[],
  resumo: ResumoPaciente[]
): PacienteCard[] {
  const situacoes = new Map(resumo.map((paciente) => [paciente.pacienteId, paciente.situacaoAtual]));
  return lista.map((paciente) => ({
    ...paciente,
    situacao: situacoes.get(paciente.id) ?? null,
  }));
}

// Junta a lista de pacientes com a situação atual (view de resumo).
export async function carregarPacientes(): Promise<PacienteCard[]> {
  const [lista, resumo] = await Promise.all([
    buscarListaPacientes(),
    buscarResumoPacientes().catch(() => []),
  ]);

  return combinarSituacoes(lista, resumo);
}

// A lista da recepção precisa mostrar erro se o resumo de situação falhar.
export async function carregarPacientesRecepcao(): Promise<PacienteCard[]> {
  const [lista, resumo] = await Promise.all([
    buscarListaPacientes(),
    buscarResumoPacientes(),
  ]);
  return combinarSituacoes(lista, resumo);
}

export function buscarPaciente(id: string): Promise<PacienteDetalhe> {
  return req<PacienteDetalhe>(`/pacientes/${encodeURIComponent(id)}`);
}