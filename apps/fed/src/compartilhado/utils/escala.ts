import { normalizar } from './format';

// Grade da agenda (visão geral do dia): blocos de INTERVALO minutos montados a
// partir da escala semanal de cada profissional, que vem da API
// (GET /profissionais?atende=true). A checagem final de disponibilidade para um
// tipo de atendimento (com a duração dele) é feita pela API em /agendamentos/horarios.

export const INTERVALO = 30;

/** Profissional com escala semanal, como vem de GET /profissionais. */
export interface ProfissionalComEscala {
  id: string;
  nome: string;
  turnos: { diaSemana: number; inicio: string; fim: string }[];
}

export const isoLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const paraData = (iso: string) => new Date(`${iso}T00:00:00`);

export const rotuloHora = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

const minutosDe = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Instante (Date) de um dia "AAAA-MM-DD" + minutos, na hora local do navegador. */
export const instanteDe = (diaIso: string, minutos: number) => {
  const d = paraData(diaIso);
  d.setHours(Math.floor(minutos / 60), minutos % 60, 0, 0);
  return d;
};

export const foiCancelado = (status: string) => normalizar(status).includes('cancel');
export const foiFalta = (status: string) => normalizar(status).includes('falt');
// Cancelado e remarcado liberam o horário (o atendimento não acontece ali).
const liberaHorario = (status: string) => foiCancelado(status) || normalizar(status) === 'remarcado';

export function horariosDoDia(
  diaIso: string,
  profissionais: ProfissionalComEscala[]
): { minutos: number; profissionais: ProfissionalComEscala[] }[] {
  const diaSemana = paraData(diaIso).getDay();
  const mapa = new Map<number, ProfissionalComEscala[]>();

  for (const prof of profissionais) {
    for (const turno of prof.turnos) {
      if (turno.diaSemana !== diaSemana) continue;
      const fim = minutosDe(turno.fim);
      for (let m = minutosDe(turno.inicio); m + INTERVALO <= fim; m += INTERVALO) {
        const lista = mapa.get(m) ?? [];
        if (!lista.some((p) => p.id === prof.id)) lista.push(prof);
        mapa.set(m, lista);
      }
    }
  }

  return Array.from(mapa.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([minutos, lista]) => ({ minutos, profissionais: lista }));
}

export interface AgendamentoBasico {
  dataHora: string;
  profissionalId: string;
  status: string;
  duracaoMin: number;
}

export type SituacaoVaga = 'livre' | 'ocupado' | 'falta' | 'passado';

export interface Vaga<T> {
  profissionalId: string;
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
  agora: Date,
  profissionais: ProfissionalComEscala[]
): DiaMontado<T> {
  const horarios: HorarioDoDia<T>[] = horariosDoDia(diaIso, profissionais).map((h) => ({
    minutos: h.minutos,
    rotulo: rotuloHora(h.minutos),
    vagas: h.profissionais.map((p) => ({
      profissionalId: p.id,
      profissional: p.nome,
      agendamentos: [] as T[],
      situacao: 'livre' as SituacaoVaga,
    })),
  }));

  let foraDaEscala = 0;
  for (const a of doDia) {
    if (liberaHorario(a.status)) continue;
    const d = new Date(a.dataHora);
    const inicio = d.getHours() * 60 + d.getMinutes();
    const fim = inicio + Math.max(a.duracaoMin, 1);
    // Ocupa todos os blocos que o atendimento cobre (ex.: 50 min ocupa 2 blocos de 30).
    let encaixou = false;
    for (const h of horarios) {
      if (h.minutos >= fim || h.minutos + INTERVALO <= inicio) continue;
      const vaga = h.vagas.find((v) => v.profissionalId === a.profissionalId);
      if (vaga) {
        vaga.agendamentos.push(a);
        encaixou = true;
      }
    }
    if (!encaixou) foraDaEscala++;
  }

  for (const h of horarios) {
    const inicio = instanteDe(diaIso, h.minutos);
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
