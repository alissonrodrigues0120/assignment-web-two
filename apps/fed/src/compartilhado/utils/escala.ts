import { PROFISSIONAIS } from '../data/mockData';
import { normalizar } from './format';

export const INTERVALO = 30;

export interface TurnoEscala {
  dias: number[];
  inicio: string;
  fim: string;
  profissional: string;
}

const ESCALA: TurnoEscala[] = [
  { dias: [1, 2, 3, 4, 5], inicio: '08:00', fim: '12:00', profissional: 'Dra. Helena Costa' },
  { dias: [1, 2, 3, 4, 5], inicio: '13:00', fim: '17:00', profissional: 'João Psicólogo' },
  { dias: [1, 3, 5], inicio: '12:00', fim: '12:30', profissional: 'Dr. Álisson Moura' },
  { dias: [2, 4], inicio: '12:00', fim: '12:30', profissional: 'Camila Freitas' },
];

export const isoLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const paraData = (iso: string) => new Date(`${iso}T00:00:00`);

export const rotuloHora = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

const minutosDe = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const foiCancelado = (status: string) => normalizar(status).includes('cancel');
export const foiFalta = (status: string) => normalizar(status).includes('falt');

const ESCALA_EFETIVA: TurnoEscala[] = (() => {
  const validos = ESCALA.filter((t) => PROFISSIONAIS.some((p) => p.nome === t.profissional));
  if (validos.length > 0) return validos;
  return PROFISSIONAIS.flatMap((p) => [
    { dias: [1, 2, 3, 4, 5], inicio: '08:00', fim: '12:00', profissional: p.nome },
    { dias: [1, 2, 3, 4, 5], inicio: '13:00', fim: '17:00', profissional: p.nome },
  ]);
})();

export function horariosDoDia(diaIso: string): { minutos: number; profissionais: string[] }[] {
  const diaSemana = paraData(diaIso).getDay();
  const mapa = new Map<number, string[]>();

  for (const turno of ESCALA_EFETIVA) {
    if (!turno.dias.includes(diaSemana)) continue;
    const fim = minutosDe(turno.fim);
    for (let m = minutosDe(turno.inicio); m + INTERVALO <= fim; m += INTERVALO) {
      const lista = mapa.get(m) ?? [];
      if (!lista.includes(turno.profissional)) lista.push(turno.profissional);
      mapa.set(m, lista);
    }
  }

  return Array.from(mapa.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([minutos, profissionais]) => ({ minutos, profissionais }));
}

export interface AgendamentoBasico {
  dataHora: string;
  profissional: string;
  status: string;
}

export type SituacaoVaga = 'livre' | 'ocupado' | 'falta' | 'passado';

export interface Vaga<T> {
  profissional: string;
  agendamentos: T[];
  situacao: SituacaoVaga;
}

export interface HorarioDoDia<T> {
  minutos: number;
  rotulo: string;
  vagas: Vaga<T>[];
}

export interface DiaMontado<T> {
  horarios: HorarioDoDia<T>[];
  foraDaEscala: number;
}

export function agruparPorDia<T extends { dataHora: string }>(lista: T[]): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const a of lista) {
    const chave = isoLocal(new Date(a.dataHora));
    const atual = mapa.get(chave);
    if (atual) atual.push(a);
    else mapa.set(chave, [a]);
  }
  return mapa;
}

export function montarDia<T extends AgendamentoBasico>(
  diaIso: string,
  doDia: T[],
  agora: Date
): DiaMontado<T> {
  const horarios: HorarioDoDia<T>[] = horariosDoDia(diaIso).map((h) => ({
    minutos: h.minutos,
    rotulo: rotuloHora(h.minutos),
    vagas: h.profissionais.map((profissional) => ({
      profissional,
      agendamentos: [] as T[],
      situacao: 'livre' as SituacaoVaga,
    })),
  }));

  let foraDaEscala = 0;
  for (const a of doDia) {
    if (foiCancelado(a.status)) continue;
    const d = new Date(a.dataHora);
    const min = d.getHours() * 60 + d.getMinutes();
    const horario = horarios.find((h) => min >= h.minutos && min < h.minutos + INTERVALO);
    const vaga = horario?.vagas.find((v) => v.profissional === a.profissional);
    if (!vaga) {
      foraDaEscala++;
      continue;
    }
    vaga.agendamentos.push(a);
  }

  for (const h of horarios) {
    const inicio = paraData(diaIso);
    inicio.setHours(Math.floor(h.minutos / 60), h.minutos % 60, 0, 0);
    for (const v of h.vagas) {
      if (v.agendamentos.length > 0) {
        v.situacao = v.agendamentos.every((a) => foiFalta(a.status)) ? 'falta' : 'ocupado';
      } else if (inicio.getTime() < agora.getTime()) {
        v.situacao = 'passado';
      }
    }
  }

  return { horarios, foraDaEscala };
}

export function resumir<T>(horarios: HorarioDoDia<T>[]) {
  let total = 0;
  let ocupados = 0;
  let livres = 0;
  let faltas = 0;
  for (const h of horarios) {
    for (const v of h.vagas) {
      total++;
      if (v.situacao === 'ocupado' || v.situacao === 'falta') ocupados++;
      if (v.situacao === 'livre') livres++;
      if (v.situacao === 'falta') faltas++;
    }
  }
  return { total, ocupados, livres, faltas };
}