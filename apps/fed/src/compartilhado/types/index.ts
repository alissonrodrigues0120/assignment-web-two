// Tipos compartilhados por todo o sistema.

export type PerfilId = 'recepcao' | 'psicologia' | 'psiquiatria';

export type Situacao = 'crise' | 'atencao' | 'estavel' | 'alta';
export type CafStatus = 'nao_retirado' | 'falta' | 'retirado';
// Mesmos valores do enum StatusAgendamento do banco; o rótulo de tela vem de rotuloStatus().
export type StatusAgendamento =
  | 'agendado'
  | 'confirmado'
  | 'realizado'
  | 'faltou'
  | 'remarcado'
  | 'cancelado';

// Nome do tipo de atendimento, como cadastrado no banco (tabela tipo_atendimento).
export type TipoAtendimento = string;

export type Origem =
  | 'Demanda espontânea'
  | 'Encaminhamento UBS'
  | 'Encaminhamento CRAS'
  | 'Hospital / UPA'
  | 'Outro';

// Cores/estilos disponíveis em <Badge /> (classes .badge--*)
export type BadgeTone =
  | Situacao
  | CafStatus
  | 'realizado'
  | 'faltou'
  | 'agendado'
  | 'acolhimento'
  | 'psiquiatrica'
  | 'psicologica'
  | 'neutro'
  | 'simulado';

export interface Usuario {
  id: PerfilId;
  /** Id do profissional logado (para filtrar "meus atendimentos"). */
  profissionalId: string;
  /** Perfil de acesso do banco: recepcao | tecnico | coordenacao | admin. */
  perfilAcesso: string;
  nome: string;
  primeiroNome: string;
  papel: string;
  inicial: string;
}

export interface Medicacao {
  nome: string;
  dose: string;
  status: CafStatus;
}

export interface Avaliacao {
  id?: string;
  dataHora: string; // ISO local: YYYY-MM-DDTHH:mm
  profissional: string;
  situacao: Situacao;
  texto: string;
}

export interface Evolucao {
  id: string;
  dataHora: string; // ISO local: YYYY-MM-DDTHH:mm
  profissional: string;
  texto: string;
}

export interface Paciente {
  id: string;
  nome: string;
  codigo: string;
  idade: number;
  nascimento: string; // dd/mm/aaaa
  sus: string;
  telefone: string;
  comoChegou: Origem;
  situacao: Situacao;
  pts: string;
  medicacoes: Medicacao[];
  avaliacoes: Avaliacao[];
  evolucoes?: Evolucao[];
}

// Agendamento como a tela usa (montado em lib/api.ts a partir da resposta da API).
export interface Agendamento {
  id: string;
  pacienteId: string;
  pacienteNome: string;
  pacienteProntuario: string;
  dataHora: string; // ISO com fuso (UTC), como vem da API
  profissionalId: string;
  profissional: string; // nome, para exibição
  tipoId: number;
  tipo: TipoAtendimento; // nome, para exibição
  duracaoMin: number;
  sala: string;
  obs: string;
  status: StatusAgendamento;
}

export interface AlertaCAF {
  pacienteId: string;
  codigo: string;
  nome: string;
  medicamento: string;
  status: CafStatus;
}

// ---- dados que entram nas funções do contexto ----

export interface NovoAgendamento {
  pacienteId: string;
  profissionalId: string;
  tipoId: number;
  dataHora: string; // ISO com fuso: new Date(...).toISOString()
  sala?: string;
  obs?: string;
  /** Agendamento (falta) que este substitui: passa a ter status "remarcado". */
  remarcaDeId?: string;
}

export interface NovoPaciente {
  nome: string;
  nascimento: string;
  idade: number;
  sus: string;
  telefone: string;
  comoChegou: Origem;
  situacao: Situacao;
}

export interface NovaAvaliacao {
  situacao: Situacao;
  texto: string;
}

export interface OpcoesAgendamento {
  pacienteId?: string;
  remarcaDeId?: string;
}

export type ModalState =
  | ({ tipo: 'agendamento' } & OpcoesAgendamento)
  | null;

// ---- Ficha de Admissão (CAPS) ----

export type GeneroAdmissao =
  | 'Mulher (Cis ou trans)'
  | 'Homem (Cis ou trans)'
  | 'Outro';

export type EscolaridadeNivel = 'EF1' | 'EF2' | 'EM' | 'ES' | 'NE';
export type EscolaridadeStatus = 'Completo' | 'Incompleto' | 'Cursando';

export type EstadoCivil =
  | 'Casado(a)'
  | 'Solteiro(a)'
  | 'União Consensual'
  | 'Viúvo(a)'
  | 'Separado(a)/Divorciado(a)';

export type EncaminhamentoAdmissao =
  | 'Demanda espontânea'
  | 'ESF'
  | 'Hospital'
  | 'UPA'
  | 'Justiça'
  | 'CRAS/CREAS'
  | 'Escola'
  | 'Outro';

export interface FichaAdmissao {
  id: string;
  pacienteId?: string;
  agendamentoId?: string;
  numeroProntuario: string;
  dataAdmissao: string; // YYYY-MM-DD ou dd/mm/aaaa
  cns: string;
  cpf: string;

  // Dados de Identificação
  nome: string;
  nomeSocial: string;
  nascimento: string; // dd/mm/aaaa (mesmo padrão de Paciente)
  idade: number | '';
  genero: GeneroAdmissao | '';
  generoOutro: string;
  filiacao: string;
  etniaCor: string;
  endereco: string;
  bairro: string;
  cidade: string;
  contato: string;
  escolaridadeNivel: EscolaridadeNivel | '';
  escolaridadeStatus: EscolaridadeStatus | '';
  estadoCivil: EstadoCivil | '';
  conjuge: string;
  temFilhos: 'Sim' | 'Não' | '';
  quantidadeFilhos: string;
  gesta: string;
  parto: string;
  aborto: string;
  responsavel: string;
  contatoResponsavel: string;

  // Dados Socioeconômicos
  profissao: string;
  situacaoAtual: string;
  rendaFamiliar: string;
  outrasRendas: string[];
  outrasRendasOutro: string;
  resideCom: string;

  // Dados Clínicos
  queixaPrincipal: string;
  encaminhamento: EncaminhamentoAdmissao | '';
  encaminhamentoOutro: string;
  possuiDiagnostico: 'Não' | 'Sim' | '';
  diagnosticosDescricao: string;
  comorbidades: string;
}

export type NovaFichaAdmissao = Omit<FichaAdmissao, 'id'>;