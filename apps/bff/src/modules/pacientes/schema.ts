import { z } from 'zod';

const responsavelSchema = z.object({
  nome: z.string().min(1).max(150),
  parentesco: z.string().max(50).optional(),
  telefone: z.string().max(20).optional(),
  principal: z.boolean().default(false),
});

const outraRendaSchema = z.object({
  tipo: z.enum(['LOAS', 'BOLSA_FAMILIA', 'PENSAO', 'OUTROS']),
  descricao: z.string().max(100).optional(),
});

const criseSchema = z.object({
  dataCrise: z.coerce.date().optional(),
  descricao: z.string().min(1),
  houveInternacao: z.boolean().optional(),
});

const familiarSchema = z.object({
  parentesco: z.string().max(50).optional(),
  descricao: z.string().min(1),
});

const medicamentoSchema = z.object({
  nome: z.string().min(1).max(150),
  concentracao: z.string().max(50).optional(),
  forma: z.string().max(50).optional(),
  posologia: z.string().max(200).optional(),
  dataInicio: z.coerce.date().optional(),
});

export const acolhimentoSchema = z.object({
  // Dados cadastrais (Paciente)
  numeroProntuario: z.string().max(20).optional(), // gerado via sequence quando ausente
  cns: z.string().length(15).optional(),
  cpf: z.string().length(11).optional(),
  nome: z.string().min(1).max(150),
  nomeSocial: z.string().max(150).optional(),
  dataNascimento: z.coerce.date().optional(),
  filiacao: z.string().max(300).optional(),
  identidadeGenero: z
    .enum(['mulher_cis', 'mulher_trans', 'homem_cis', 'homem_trans', 'outro'])
    .optional(),
  etniaCor: z
    .enum(['branca', 'preta', 'parda', 'amarela', 'indigena', 'nao_informada'])
    .optional(),
  endereco: z.string().max(200).optional(),
  bairro: z.string().max(80).optional(),
  cidade: z.string().max(80).optional(),
  uf: z.string().length(2).optional(),
  telefone: z.string().max(20).optional(),
  escolaridadeNivel: z.enum(['IEF1', 'IEF2', 'IEM', 'IES']).optional(),
  escolaridadeSituacao: z.enum(['completo', 'incompleto', 'cursando']).optional(),
  estadoCivil: z
    .enum(['casado', 'solteiro', 'uniao_consensual', 'viuvo', 'separado_divorciado'])
    .optional(),
  conjuge: z.string().max(150).optional(),
  temFilhos: z.boolean().optional(),
  qtdFilhos: z.number().int().min(0).max(32767).optional(),
  gestacoes: z.number().int().min(0).max(32767).optional(),
  partos: z.number().int().min(0).max(32767).optional(),
  abortos: z.number().int().min(0).max(32767).optional(),
  profissao: z.string().max(100).optional(),
  situacaoOcupacional: z.string().max(100).optional(),
  rendaFamiliar: z.number().nonnegative().optional(),
  resideCom: z.string().max(200).optional(),
  idExternoPrefeitura: z.string().max(50).optional(),
  responsaveis: z.array(responsavelSchema).default([]),
  outrasRendas: z.array(outraRendaSchema).default([]),

  // Encaminhamento e acolhimento (Admissao)
  origemId: z.number().int().positive(),
  dataAdmissao: z.coerce.date().optional(),
  encaminhamentoDoc: z.string().max(255).optional(),
  queixaPrincipal: z.string().optional(),
  diagnostico: z.string().optional(),
  comorbidades: z.string().optional(),
  observacoes: z.string().optional(),
  elegivel: z.boolean().optional(),
  motivoInelegivel: z.string().optional(),

  // Histórico levantado no acolhimento
  crises: z.array(criseSchema).default([]),
  familia: z.array(familiarSchema).default([]),
  medicamentos: z.array(medicamentoSchema).default([]),

  // Situação / retorno e PTS
  estado: z.enum(['estavel', 'atencao', 'crise']).optional(),
  justificativa: z.string().optional(),
  retornoSugeridoEm: z.coerce.date().optional(),
  objetivos: z.string().optional(),
  equipeIds: z.array(z.string()).default([]),
});

export type AcolhimentoInput = z.infer<typeof acolhimentoSchema>;

export const listarPacientesSchema = z.object({
  nome: z.string().max(150).optional(),
  take: z.coerce.number().int().min(1).max(100).default(20),
  skip: z.coerce.number().int().min(0).default(0),
});

export const resumoPacientesSchema = z.object({
  situacao: z.enum(['estavel', 'atencao', 'crise']).optional(),
});

export type ResumoFiltros = z.infer<typeof resumoPacientesSchema>;

// Avaliação de equipe (PacienteSituacao)
export const avaliacaoEquipeSchema = z.object({
  estado: z.enum(['estavel', 'atencao', 'crise']),
  justificativa: z.string().optional(),
  retornoSugeridoEm: z.coerce.date().optional(),
});

export type AvaliacaoEquipeInput = z.infer<typeof avaliacaoEquipeSchema>;

// Evolução clínica (Atendimento)
export const evolucaoClinicaSchema = z.object({
  tipoId: z.number().int().positive(),
  evolucao: z.string().min(1),
  agendamentoId: z.string().transform((v) => BigInt(v)).optional(),
});

export type EvolucaoClinicaInput = z.infer<typeof evolucaoClinicaSchema>;

export const listarEvolucoesSchema = z.object({
  take: z.coerce.number().int().min(1).max(100).default(20),
  skip: z.coerce.number().int().min(0).default(0),
});

export type ListarEvolucoesFiltros = z.infer<typeof listarEvolucoesSchema>;
