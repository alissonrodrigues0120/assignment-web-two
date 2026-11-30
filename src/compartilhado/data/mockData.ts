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

// Data "de hoje" fixa para o exemplo. Em produção: new Date()
export const HOJE = new Date(2026, 10, 28, 10, 0);

// Perfis de exemplo (cada perfil tem sua pasta: src/recepcao, src/psicologia e src/psiquiatria).
export const USUARIOS: Record<PerfilId, Usuario> = {
  recepcao: { id: 'recepcao', nome: 'Joana Ribeiro', primeiroNome: 'Joana', papel: 'Recepção', inicial: 'J' },
  psicologia: { id: 'psicologia', nome: 'Dra. Helena Costa', primeiroNome: 'Helena', papel: 'Psicologia', inicial: 'H' },
  psiquiatria: { id: 'psiquiatria', nome: 'Dr. Álisson Moura', primeiroNome: 'Álisson', papel: 'Psiquiatria', inicial: 'Á' },
};

// Cabeçalho da Folha de evolução (igual ao papel usado no serviço)
export const INSTITUICAO: readonly string[] = [
  'Prefeitura Municipal de Quixadá',
  'Secretaria Municipal da Saúde de Quixadá',
  'Centro de Atenção Psicossocial – CAPS',
];

export const PROFISSIONAIS: Profissional[] = [
  { id: 'helena', nome: 'Dra. Helena Costa', funcao: 'Psicologia' },
  { id: 'alisson', nome: 'Dr. Álisson Moura', funcao: 'Psiquiatria' },
  { id: 'camila', nome: 'Camila Freitas', funcao: 'Enfermagem' },
];

export const TIPOS: TipoDefinicao[] = [
  { id: 'Consulta psicológica', profissional: 'Dra. Helena Costa' },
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
      { id: 'e1', dataHora: '2026-11-14T09:40', profissional: 'Dra. Helena Costa',
        texto: 'Paciente chegou ao serviço agitado, relatando insônia há três noites e discurso acelerado. Acolhido e orientado. Mantido em observação. Realizado contato com a irmã.' },
      { id: 'e2', dataHora: '2026-11-18T10:15', profissional: 'Dra. Helena Costa',
        texto: 'Retorno após atendimento psiquiátrico. Refere melhora parcial do sono, mantém irritabilidade. Reforçada a adesão à medicação. Combinado retorno na próxima semana.' },
    ],
    medicacoes: [
      { nome: 'Risperidona', dose: '2 mg · 2x ao dia', status: 'nao_retirado' },
      { nome: 'Clonazepam', dose: '2 mg · à noite', status: 'falta' },
    ],
    avaliacoes: [
      { dataHora: '2026-11-14T09:00', profissional: 'Dra. Helena Costa', situacao: 'crise',
        texto: 'Paciente com piora significativa. Intensificar acompanhamento.' },
    ],
  },
  {
    id: 'p46', nome: 'Thaís Cavalcante', codigo: 'CAPS-01046', idade: 25,
    nascimento: '12/02/2001', sus: '700 5521 8830 1190', telefone: '(85) 98877-2104',
    comoChegou: 'Hospital / UPA', situacao: 'crise',
    pts: 'Retorno semanal com psiquiatria e grupo terapêutico às quartas.',
    evolucoes: [
      { id: 'e3', dataHora: '2026-11-18T10:00', profissional: 'Dra. Helena Costa',
        texto: 'Paciente comparece acompanhada da mãe. Relata episódio de choro intenso e isolamento nos últimos dias. Sem ideação referida no momento. Mantido PTS.' },
    ],
    medicacoes: [{ nome: 'Olanzapina', dose: '10 mg · à noite', status: 'nao_retirado' }],
    avaliacoes: [
      { dataHora: '2026-11-18T10:00', profissional: 'Dra. Helena Costa', situacao: 'crise',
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
      { dataHora: '2026-11-19T09:30', profissional: 'Dra. Helena Costa', situacao: 'atencao',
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
  {
    id: 'p51', nome: 'Antônio Pereira', codigo: 'CAPS-01051', idade: 54,
    nascimento: '17/11/1972', sus: '706 3321 9900 4418', telefone: '(85) 98120-7745',
    comoChegou: 'Encaminhamento UBS', situacao: 'estavel',
    pts: ptsPadrao,
    medicacoes: [{ nome: 'Lítio', dose: '300 mg · 2x ao dia', status: 'retirado' }],
    avaliacoes: [],
  },
  {
    id: 'p45', nome: 'Eduardo Lima', codigo: 'CAPS-01045', idade: 57,
    nascimento: '02/08/1969', sus: '707 4410 2213 6650', telefone: '(85) 99871-3320',
    comoChegou: 'Demanda espontânea', situacao: 'estavel',
    pts: ptsPadrao,
    medicacoes: [{ nome: 'Sertralina', dose: '50 mg · manhã', status: 'retirado' }],
    avaliacoes: [],
  },
  {
    id: 'p50', nome: 'Francisca Sousa', codigo: 'CAPS-01050', idade: 69,
    nascimento: '25/12/1956', sus: '708 9012 3345 7712', telefone: '(85) 98765-4410',
    comoChegou: 'Hospital / UPA', situacao: 'estavel',
    pts: ptsPadrao,
    medicacoes: [{ nome: 'Sertralina', dose: '50 mg · manhã', status: 'falta' }],
    avaliacoes: [],
  },
  {
    id: 'p48', nome: 'Isabela Nunes', codigo: 'CAPS-01048', idade: 30,
    nascimento: '14/03/1996', sus: '709 2214 5567 1103', telefone: '(85) 99411-9082',
    comoChegou: 'Encaminhamento UBS', situacao: 'estavel',
    pts: ptsPadrao,
    medicacoes: [{ nome: 'Fluoxetina', dose: '20 mg · manhã', status: 'retirado' }],
    avaliacoes: [],
  },
  {
    id: 'p40', nome: 'Mariana Campos', codigo: 'CAPS-01040', idade: 35,
    nascimento: '08/10/1991', sus: '710 6678 1120 3394', telefone: '(85) 98533-6120',
    comoChegou: 'Demanda espontânea', situacao: 'estavel',
    pts: ptsPadrao,
    medicacoes: [{ nome: 'Quetiapina', dose: '25 mg · à noite', status: 'retirado' }],
    avaliacoes: [],
  },
  {
    id: 'p43', nome: 'Rodrigo Castro', codigo: 'CAPS-01043', idade: 48,
    nascimento: '19/07/1978', sus: '711 3345 8890 2201', telefone: '(85) 99250-1187',
    comoChegou: 'Encaminhamento CRAS', situacao: 'estavel',
    pts: ptsPadrao,
    medicacoes: [{ nome: 'Carbamazepina', dose: '200 mg · 2x ao dia', status: 'retirado' }],
    avaliacoes: [],
  },
  {
    id: 'p47', nome: 'Rafael Gomes', codigo: 'CAPS-01047', idade: 37,
    nascimento: '05/04/1989', sus: '712 7781 0034 5568', telefone: '(85) 98604-2279',
    comoChegou: 'Demanda espontânea', situacao: 'alta',
    pts: 'Alta concedida após estabilização. Retorno apenas se necessário.',
    medicacoes: [],
    avaliacoes: [],
  },
];

export const AGENDAMENTOS_INICIAIS: Agendamento[] = [
  { id: 'a1', pacienteId: 'p41', dataHora: '2026-11-17T08:00', profissional: 'Dr. Álisson Moura', sala: 'Sala 2', tipo: 'Consulta psiquiátrica', status: 'Realizado', obs: '' },
  { id: 'a2', pacienteId: 'p41', dataHora: '2026-11-16T09:00', profissional: 'Camila Freitas', sala: 'Sala 1', tipo: 'Acolhimento', status: 'Faltou', obs: '' },
  { id: 'a3', pacienteId: 'p41', dataHora: '2026-11-11T08:00', profissional: 'Dr. Álisson Moura', sala: 'Sala 2', tipo: 'Consulta psiquiátrica', status: 'Realizado', obs: '' },
  { id: 'a4', pacienteId: 'p46', dataHora: '2026-11-18T10:00', profissional: 'Dra. Helena Costa', sala: 'Sala 3', tipo: 'Consulta psicológica', status: 'Realizado', obs: '' },
  { id: 'a5', pacienteId: 'p44', dataHora: '2026-11-12T14:00', profissional: 'Dra. Helena Costa', sala: 'Sala 3', tipo: 'Consulta psicológica', status: 'Realizado', obs: '' },
  { id: 'a6', pacienteId: 'p49', dataHora: '2026-11-19T09:00', profissional: 'Camila Freitas', sala: 'Sala 1', tipo: 'Acolhimento', status: 'Realizado', obs: '' },
  { id: 'a7', pacienteId: 'p42', dataHora: '2026-11-10T15:00', profissional: 'Dr. Álisson Moura', sala: 'Sala 2', tipo: 'Consulta psiquiátrica', status: 'Realizado', obs: '' },
];
