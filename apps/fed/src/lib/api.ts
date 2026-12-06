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
  situacoes: Array<{
    estado: string;
    dataAvaliacao: string;
    justificativa?: string | null;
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