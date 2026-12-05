import { z } from 'zod';
import type { StatusAgendamento } from '@prisma/client';

export const criarAgendamentoSchema = z.object({
  pacienteId: z.string().transform((v) => BigInt(v)),
  profissionalId: z.string().transform((v) => BigInt(v)),
  tipoId: z.number().int().positive(),
  dataHora: z.coerce.date(),
});

export type CriarAgendamentoInput = z.infer<typeof criarAgendamentoSchema>;

export const listarAgendamentosSchema = z.object({
  pacienteId: z.string().transform((v) => BigInt(v)).optional(),
  profissionalId: z.string().transform((v) => BigInt(v)).optional(),
  status: z.enum(['agendado', 'confirmado', 'realizado', 'faltou', 'remarcado', 'cancelado']).optional(),
  dataInicio: z.coerce.date().optional(),
  dataFim: z.coerce.date().optional(),
  take: z.coerce.number().int().min(1).max(100).default(20),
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