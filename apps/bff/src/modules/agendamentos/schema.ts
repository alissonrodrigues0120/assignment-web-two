import { z } from 'zod';
import type { StatusAgendamento } from '@prisma/client';

const idBigInt = z.string().regex(/^\d+$/, 'ID inválido').transform((v) => BigInt(v));

export const criarAgendamentoSchema = z.object({
  pacienteId: idBigInt,
  profissionalId: idBigInt,
  tipoId: z.number().int().positive(),
  // Envie com fuso (ex.: toISOString() do navegador); sem fuso, seria lido como UTC.
  dataHora: z.coerce.date(),
  sala: z.string().trim().max(30).optional(),
  observacao: z.string().trim().max(500).optional(),
});

// Grade de horários de um dia. Com tipoId, só entram profissionais compatíveis
// e "disponivel" considera a duração do tipo.
export const horariosSchema = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD'),
  tipoId: z.coerce.number().int().positive().optional(),
  profissionalId: idBigInt.optional(),
});

export type HorariosFiltros = z.infer<typeof horariosSchema>;

export type CriarAgendamentoInput = z.infer<typeof criarAgendamentoSchema>;

export const listarAgendamentosSchema = z.object({
  pacienteId: z.string().transform((v) => BigInt(v)).optional(),
  profissionalId: z.string().transform((v) => BigInt(v)).optional(),
  status: z.enum(['agendado', 'confirmado', 'realizado', 'faltou', 'remarcado', 'cancelado']).optional(),
  dataInicio: z.coerce.date().optional(),
  dataFim: z.coerce.date().optional(),
  // A agenda busca um período inteiro (semana/mês), por isso o limite é maior.
  take: z.coerce.number().int().min(1).max(500).default(20),
  skip: z.coerce.number().int().min(0).default(0),
});

export type ListarAgendamentosFiltros = z.infer<typeof listarAgendamentosSchema>;

export const atualizarStatusAgendamentoSchema = z.object({
  status: z.enum(['agendado', 'confirmado', 'realizado', 'faltou', 'remarcado', 'cancelado']),
  motivoFalta: z.string().max(500).optional(),
  contatadoEm: z.coerce.date().optional(),
  canalContato: z.enum(['ligacao', 'whatsapp', 'agente_saude', 'presencial']).optional(),
});

export type AtualizarStatusAgendamentoInput = z.infer<typeof atualizarStatusAgendamentoSchema>;