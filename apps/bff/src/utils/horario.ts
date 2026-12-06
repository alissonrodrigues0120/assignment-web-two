// Utilitários de data/hora da agenda.
//
// A escala (disponibilidade_profissional) guarda horas "de parede" do CAPS,
// ex.: 08:00–12:00, em colunas TIME. Os agendamentos ficam em TIMESTAMPTZ (UTC).
// Quixadá usa America/Fortaleza: UTC−3 o ano todo (sem horário de verão),
// então a conversão usa um deslocamento fixo e não depende do fuso do servidor
// (o container Docker roda em UTC).

const FUSO_CAPS_MIN = -3 * 60;
const MS_MIN = 60_000;

/** Tamanho dos blocos da grade de horários da agenda. */
export const INTERVALO_AGENDA_MIN = 30;

/** Date (instante UTC) -> data "deslocada" cujos campos UTC são a hora local do CAPS. */
function paraLocal(instante: Date): Date {
  return new Date(instante.getTime() + FUSO_CAPS_MIN * MS_MIN);
}

/** Dia da semana local do CAPS (0 = domingo ... 6 = sábado). */
export function diaSemanaLocal(instante: Date): number {
  return paraLocal(instante).getUTCDay();
}

/** Minutos desde a meia-noite local do CAPS. */
export function minutosLocais(instante: Date): number {
  const l = paraLocal(instante);
  return l.getUTCHours() * 60 + l.getUTCMinutes();
}

/** "AAAA-MM-DD" local do CAPS. */
export function dataLocalIso(instante: Date): string {
  return paraLocal(instante).toISOString().slice(0, 10);
}

/** Instante UTC de "AAAA-MM-DD" + minutos, na hora local do CAPS. */
export function instanteLocal(dataIso: string, minutos: number): Date {
  const meiaNoiteUtc = Date.parse(`${dataIso}T00:00:00Z`);
  return new Date(meiaNoiteUtc + (minutos - FUSO_CAPS_MIN) * MS_MIN);
}

/** Soma minutos a um instante. */
export function somarMinutos(instante: Date, minutos: number): Date {
  return new Date(instante.getTime() + minutos * MS_MIN);
}

/** Coluna TIME do Prisma (Date em 1970-01-01 UTC) -> minutos desde a meia-noite. */
export function minutosDeTime(valor: Date): number {
  return valor.getUTCHours() * 60 + valor.getUTCMinutes();
}

/** "HH:MM" -> minutos desde a meia-noite. */
export function minutosDeHhmm(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Minutos desde a meia-noite -> "HH:MM". */
export function hhmm(minutos: number): string {
  const h = String(Math.floor(minutos / 60)).padStart(2, '0');
  const m = String(minutos % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/** "HH:MM" -> valor para gravar numa coluna TIME pelo Prisma. */
export function timeDeHhmm(valor: string): Date {
  return new Date(`1970-01-01T${valor}:00.000Z`);
}

/** Dois intervalos [inicio, fim) se sobrepõem? */
export function sobrepoe(inicioA: Date, fimA: Date, inicioB: Date, fimB: Date): boolean {
  return inicioA < fimB && inicioB < fimA;
}
