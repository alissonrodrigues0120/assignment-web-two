import type {
  Agendamento,
  CafStatus,
  Origem,
  Paciente,
  PerfilId,
  Profissional,
  Situacao,
  TipoDefinicao,
  Usuario,
} from '../types';

export const HOJE = new Date(2026, 10, 28, 10, 0);

export const USUARIOS: Record<PerfilId, Usuario> = {
  recepcao: { id: 'recepcao', nome: 'Joana Ribeiro', primeiroNome: 'Joana', papel: 'Recepção', inicial: 'J' },
  psicologia: { id: 'psicologia', nome: 'João Psicólogo', primeiroNome: 'João', papel: 'Psicologia', inicial: 'J' },
  psiquiatria: { id: 'psiquiatria', nome: 'Dr. Álisson Moura', primeiroNome: 'Álisson', papel: 'Psiquiatria', inicial: 'Á' },
};

// Cabeçalho da Folha de evolução
export const INSTITUICAO: readonly string[] = [
  'Prefeitura Municipal de Quixadá',
  'Secretaria Municipal da Saúde de Quixadá',
  'Centro de Atenção Psicossocial – CAPS',
];

export const PROFISSIONAIS: Profissional[] = [
  { id: 'joao', nome: 'João Psicólogo', funcao: 'Psicologia' },
  { id: 'alisson', nome: 'Dr. Álisson Moura', funcao: 'Psiquiatria' },
  { id: 'camila', nome: 'Camila Freitas', funcao: 'Enfermagem' },
];

export const TIPOS: TipoDefinicao[] = [
  { id: 'Consulta psicológica', profissional: 'João Psicólogo' },
  { id: 'Consulta psiquiátrica', profissional: 'Dr. Álisson Moura' },
  { id: 'Acolhimento', profissional: 'Camila Freitas' },
  { id: 'Enfermagem', profissional: 'Camila Freitas' },
];

export const SALAS: readonly string[] = ['Sala 1', 'Sala 2', 'Sala 3', 'Sala 4'];

export const STATUS_AGENDAMENTO = ['Agendado', 'Realizado', 'Faltou', 'Cancelado'] as const;

export const ORIGENS: readonly Origem[] = [
  'Demanda espontânea',
  'Encaminhamento UBS',
  'Encaminhamento CRAS',
  'Hospital / UPA',
  'Outro',
];

export const SITUACOES: Record<Situacao, string> = {
  crise: 'Em crise',
  atencao: 'Atenção',
  estavel: 'Estável',
  alta: 'Alta',
};

export const CAF_LABEL: Record<CafStatus, string> = {
  nao_retirado: 'Não retirado',
  falta: 'Em falta no CAF',
  retirado: 'Retirado',
};

const ptsPadrao = 'Acompanhamento regular com consultas e reavaliação mensal pela equipe.';

export const PACIENTES_INICIAIS: Paciente[] = [
  {
    id: 'p41', nome: 'Felipe Rocha', codigo: 'CAPS-01041', idade: 41,
    nascimento: '03/09/1985', sus: '898 0023 1100 4402', telefone: '(85) 99120-3381',
    comoChegou: 'Demanda espontânea', situacao: 'crise',
    pts: 'Acompanhamento intensivo: atendimento diário de enfermagem, avaliação psiquiátrica semanal e contato com a família.',
    evolucoes: [
      { id: 'e1', dataHora: '2026-11-14T09:40', profissional: 'João Psicólogo',
        texto: 'Paciente chegou ao serviço agitado, relatando insônia há três noites e discurso acelerado. Acolhido e orientado. Mantido em observação.' },
      { id: 'e2', dataHora: '2026-11-18T10:15', profissional: 'João Psicólogo',
        texto: 'Retorno após atendimento. Refere melhora parcial do sono, mantém irritabilidade. Combinado retorno na próxima semana.' },
    ],
    medicacoes: [
      { nome: 'Risperidona', dose: '2 mg · 2x ao dia', status: 'nao_retirado' },
      { nome: 'Clonazepam', dose: '2 mg · à noite', status: 'falta' },
    ],
    avaliacoes: [
      { dataHora: '2026-11-14T09:00', profissional: 'João Psicólogo', situacao: 'crise',
        texto: 'Paciente com piora significativa. Intensificar acompanhamento.' },
    ],
  },
  {
    id: 'p46', nome: 'Thaís Cavalcante', codigo: 'CAPS-01046', idade: 25,
    nascimento: '12/02/2001', sus: '700 5521 8830 1190', telefone: '(85) 98877-2104',
    comoChegou: 'Hospital / UPA', situacao: 'crise',
    pts: 'Retorno semanal com psicologia e grupo terapêutico.',
    evolucoes: [
      { id: 'e3', dataHora: '2026-11-18T10:00', profissional: 'João Psicólogo',
        texto: 'Paciente comparece acompanhada da mãe. Relata episódio de choro intenso e isolamento nos últimos dias. Mantido PTS.' },
    ],
    medicacoes: [{ nome: 'Olanzapina', dose: '10 mg · à noite', status: 'nao_retirado' }],
    avaliacoes: [
      { dataHora: '2026-11-18T10:00', profissional: 'João Psicólogo', situacao: 'crise',
        texto: 'Episódio agudo recente. Manter vigilância e contato com a família.' },
    ],
  },
  {
    id: 'p49', nome: 'Lucas Barbosa', codigo: 'CAPS-01049', idade: 23,
    nascimento: '21/06/2003', sus: '701 2290 4417 8821', telefone: '(85) 99644-0172',
    comoChegou: 'Encaminhamento UBS', situacao: 'atencao',
    pts: 'Acolhimento inicial e avaliação para definição do plano terapêutico.',
    medicacoes: [],
    avaliacoes: [
      { dataHora: '2026-11-19T09:30', profissional: 'João Psicólogo', situacao: 'atencao',
        texto: 'Ansiedade elevada, sem risco imediato. Reavaliar em duas semanas.' },
    ],
  },
  {
    id: 'p42', nome: 'Natália Vieira', codigo: 'CAPS-01042', idade: 27,
    nascimento: '30/01/1999', sus: '702 8841 0933 2275', telefone: '(85) 98211-5530',
    comoChegou: 'Demanda espontânea', situacao: 'atencao',
    pts: ptsPadrao,
    medicacoes: [{ nome: 'Fluoxetina', dose: '20 mg · manhã', status: 'retirado' }],
    avaliacoes: [],
  },
  {
    id: 'p44', nome: 'Priscila Martins', codigo: 'CAPS-01044', idade: 32,
    nascimento: '09/05/1994', sus: '705 1130 6672 9014', telefone: '(85) 99302-8841',
    comoChegou: 'Encaminhamento CRAS', situacao: 'atencao',
    pts: ptsPadrao,
    medicacoes: [{ nome: 'Escitalopram', dose: '10 mg · manhã', status: 'nao_retirado' }],
    avaliacoes: [],
  },
];

export const AGENDAMENTOS_INICIAIS: Agendamento[] = [
  { id: 'a1', pacienteId: 'p41', dataHora: '2026-11-28T14:00', profissional: 'João Psicólogo', sala: 'Sala 3', tipo: 'Consulta psicológica', status: 'Agendado', obs: '' },
  { id: 'a2', pacienteId: 'p46', dataHora: '2026-11-28T15:00', profissional: 'João Psicólogo', sala: 'Sala 3', tipo: 'Consulta psicológica', status: 'Agendado', obs: '' },
  { id: 'a3', pacienteId: 'p41', dataHora: '2026-11-17T08:00', profissional: 'Dr. Álisson Moura', sala: 'Sala 2', tipo: 'Consulta psiquiátrica', status: 'Realizado', obs: '' },
  { id: 'a4', pacienteId: 'p46', dataHora: '2026-11-18T10:00', profissional: 'João Psicólogo', sala: 'Sala 3', tipo: 'Consulta psicológica', status: 'Realizado', obs: '' },
  { id: 'a5', pacienteId: 'p44', dataHora: '2026-11-12T14:00', profissional: 'João Psicólogo', sala: 'Sala 3', tipo: 'Consulta psicológica', status: 'Realizado', obs: '' },
  { id: 'a6', pacienteId: 'p49', dataHora: '2026-11-19T09:00', profissional: 'Camila Freitas', sala: 'Sala 1', tipo: 'Acolhimento', status: 'Realizado', obs: '' },
  { id: 'a7', pacienteId: 'p42', dataHora: '2026-11-10T15:00', profissional: 'Dr. Álisson Moura', sala: 'Sala 2', tipo: 'Consulta psiquiátrica', status: 'Realizado', obs: '' },
];