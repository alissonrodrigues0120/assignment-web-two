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
  numeroProntuario: string;
  dataNascimento?: string | null;
  criadoEm?: string;
  situacao?: string | null; // crise | atencao | estavel (vem de /pacientes/resumo)
  // Ainda sem rota na API: ficam vazios até a agenda e o CAF serem ligados.
  proximoAtendimento?: string | null;
  cafStatus?: string | null; // retirado | nao_retirado | em_falta | sem_medicacao
}

// Junta a lista de pacientes com a situação atual (view de resumo).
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