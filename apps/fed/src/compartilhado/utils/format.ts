import type {
  AlertaCAF,
  BadgeTone,
  CafStatus,
  Paciente,
  StatusAgendamento,
  TipoAtendimento,
} from '../types';

const pad = (n: number): string => String(n).padStart(2, '0');

export const mesmoDia = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const inicioDoDia = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const somarDias = (d: Date, n: number): Date => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const fmtHora = (iso: string): string => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const fmtDataCurta = (iso: string): string => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}`;
};

export const fmtDataHoraCurta = (iso: string): string => `${fmtDataCurta(iso)} ${fmtHora(iso)}`;

// "28/11/2026 às 10:00" a partir de um ISO local (YYYY-MM-DDTHH:mm)
export const fmtDataHoraCompleta = (iso: string): string => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} às ${fmtHora(iso)}`;
};

export const paraInputDateTime = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const capitalizar = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const dataLonga = (d: Date): string =>
  capitalizar(
    d.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  );

export const normalizar = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// ---- helpers de domínio ----

// Resumo do CAF no card do paciente: primeira pendência, senão "retirado"; null = sem medicação
export const resumoCAF = (paciente: Paciente): CafStatus | null => {
  if (!paciente.medicacoes.length) return null;
  const pendente = paciente.medicacoes.find((m) => m.status !== 'retirado');
  return pendente ? pendente.status : 'retirado';
};

// Lista plana de alertas (não retirado / em falta), ordenada pelo código do paciente
export const alertasCAF = (pacientes: Paciente[]): AlertaCAF[] =>
  pacientes
    .flatMap((p) =>
      p.medicacoes
        .filter((m) => m.status !== 'retirado')
        .map((m) => ({
          pacienteId: p.id,
          codigo: p.codigo,
          nome: p.nome,
          medicamento: m.nome,
          status: m.status,
        }))
    )
    .sort((a, b) => a.codigo.localeCompare(b.codigo));

// Os nomes vêm do banco (tipo_atendimento); a cor segue a área do atendimento.
export const toneDoTipo = (tipo: TipoAtendimento): BadgeTone => {
  const t = normalizar(tipo);
  if (t.includes('psiquiatr')) return 'psiquiatrica';
  if (t.includes('psicolog')) return 'psicologica';
  if (t.includes('acolhimento')) return 'acolhimento';
  return 'neutro';
};

// Status como vêm da API (minúsculas, iguais ao enum do banco).
export const STATUS_AGENDAMENTO: { valor: StatusAgendamento; rotulo: string }[] = [
  { valor: 'agendado', rotulo: 'Agendado' },
  { valor: 'confirmado', rotulo: 'Confirmado' },
  { valor: 'realizado', rotulo: 'Realizado' },
  { valor: 'faltou', rotulo: 'Faltou' },
  { valor: 'remarcado', rotulo: 'Remarcado' },
  { valor: 'cancelado', rotulo: 'Cancelado' },
];

export const rotuloStatus = (status: string): string =>
  STATUS_AGENDAMENTO.find((s) => s.valor === status)?.rotulo ?? status;

export const toneDoStatus = (status: string): BadgeTone => {
  if (status === 'realizado') return 'realizado';
  if (status === 'faltou') return 'faltou';
  if (status === 'cancelado' || status === 'remarcado') return 'neutro';
  return 'agendado';
};

// "88998124567" -> "(88) 99812-4567". Aceita também valores antigos já mascarados.
export const fmtTelefone = (valor?: string | null): string => {
  if (!valor) return '–';
  const d = valor.replace(/\D/g, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return valor;
};
