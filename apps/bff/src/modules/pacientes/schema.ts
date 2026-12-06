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
  identidadeGeneroDescricao: z.string().max(80).optional(),
  etniaCor: z
    .enum(['branca', 'preta', 'parda', 'amarela', 'indigena', 'nao_informada'])
    .optional(),
  endereco: z.string().max(200).optional(),
  bairro: z.string().max(80).optional(),
  cidade: z.string().max(80).optional(),
  uf: z.string().length(2).optional(),
  telefone: z.string().max(20).optional(),
  escolaridadeNivel: z.enum(['IEF1', 'IEF2', 'IEM', 'IES', 'NE']).optional(),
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

// Atualização (PATCH). Diferente da criação, todo campo é opcional e os
// campos anuláveis aceitam `null` para que o frontend consiga limpá-los.
// Omitir um campo significa "não alterar"; enviar `null` significa "apagar".
const textoOpcional = (max: number) => z.string().max(max).nullish();
const inteiroPequeno = z.number().int().min(0).max(32767).nullish();

const criseAtualizacaoSchema = criseSchema.extend({
  id: z.string().optional(),
  dataCrise: z.coerce.date().nullish(),
});

const familiarAtualizacaoSchema = familiarSchema.extend({
  id: z.string().optional(),
  parentesco: z.string().max(50).nullish(),
});

const medicamentoAtualizacaoSchema = medicamentoSchema.extend({
  id: z.string().optional(),
  concentracao: z.string().max(50).nullish(),
  forma: z.string().max(50).nullish(),
  posologia: z.string().max(200).nullish(),
  dataInicio: z.coerce.date().nullish(),
  dataFim: z.coerce.date().nullish(),
  ativo: z.boolean().optional(),
});

export const atualizarPacienteSchema = z.object({
  // ===== Dados cadastrais (Paciente) =====
  numeroProntuario: z.string().min(1).max(20).optional(),
  cns: z.string().length(15).nullish(),
  cpf: z.string().length(11).nullish(),
  nome: z.string().min(1).max(150).optional(),
  nomeSocial: textoOpcional(150),
  dataNascimento: z.coerce.date().nullish(),
  filiacao: textoOpcional(300),
  identidadeGenero: z
    .enum(['mulher_cis', 'mulher_trans', 'homem_cis', 'homem_trans', 'outro'])
    .nullish(),
  identidadeGeneroDescricao: textoOpcional(80),
  etniaCor: z
    .enum(['branca', 'preta', 'parda', 'amarela', 'indigena', 'nao_informada'])
    .nullish(),
  endereco: textoOpcional(200),
  bairro: textoOpcional(80),
  cidade: textoOpcional(80),
  uf: z.string().length(2).nullish(),
  telefone: textoOpcional(20),
  escolaridadeNivel: z.enum(['IEF1', 'IEF2', 'IEM', 'IES', 'NE']).nullish(),
  escolaridadeSituacao: z.enum(['completo', 'incompleto', 'cursando']).nullish(),
  estadoCivil: z
    .enum(['casado', 'solteiro', 'uniao_consensual', 'viuvo', 'separado_divorciado'])
    .nullish(),
  conjuge: textoOpcional(150),
  temFilhos: z.boolean().nullish(),
  qtdFilhos: inteiroPequeno,
  gestacoes: inteiroPequeno,
  partos: inteiroPequeno,
  abortos: inteiroPequeno,
  profissao: textoOpcional(100),
  situacaoOcupacional: textoOpcional(100),
  rendaFamiliar: z.number().nonnegative().nullish(),
  resideCom: textoOpcional(200),
  idExternoPrefeitura: textoOpcional(50),

  // Omitir mantém a lista atual; enviar [] remove todos.
  responsaveis: z.array(responsavelSchema).optional(),
  outrasRendas: z.array(outraRendaSchema).optional(),

  // ===== Admissão mais recente =====
  origemId: z.number().int().positive().optional(),
  dataAdmissao: z.coerce.date().optional(),
  encaminhamentoDoc: textoOpcional(255),
  queixaPrincipal: z.string().nullish(),
  diagnostico: z.string().nullish(),
  comorbidades: z.string().nullish(),
  observacoes: z.string().nullish(),
  elegivel: z.boolean().nullish(),
  motivoInelegivel: z.string().nullish(),

  // ===== Histórico clínico =====
  crises: z.array(criseAtualizacaoSchema).optional(),
  familia: z.array(familiarAtualizacaoSchema).optional(),
  medicamentos: z.array(medicamentoAtualizacaoSchema).optional(),
});

export type AtualizarPacienteInput = z.infer<typeof atualizarPacienteSchema>;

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
