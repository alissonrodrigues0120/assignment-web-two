import { prisma } from '../../client';
import { AppError } from '../../utils/erros';
import type { Prisma } from '@prisma/client';
import type { CriarAgendamentoInput, ListarAgendamentosFiltros, AtualizarStatusAgendamentoInput } from './schema';

export async function criarAgendamento(input: CriarAgendamentoInput, profissionalId: bigint) {
  const [paciente, profissional, tipo] = await Promise.all([
    prisma.paciente.findUnique({ where: { id: input.pacienteId } }),
    prisma.profissional.findUnique({ where: { id: input.profissionalId, ativo: true } }),
    prisma.tipoAtendimento.findUnique({ where: { id: input.tipoId } }),
  ]);

  if (!paciente) throw new AppError(404, 'Paciente não encontrado');
  if (!profissional) throw new AppError(404, 'Profissional não encontrado ou inativo');
  if (!tipo) throw new AppError(404, 'Tipo de atendimento não encontrado');

  const conflito = await prisma.agendamento.findFirst({
    where: {
      profissionalId: input.profissionalId,
      dataHora: input.dataHora,
      status: { in: ['agendado', 'confirmado'] },
    },
  });
  if (conflito) throw new AppError(409, 'Profissional já possui agendamento neste horário');

  return prisma.agendamento.create({
    data: {
      pacienteId: input.pacienteId,
      profissionalId: input.profissionalId,
      tipoId: input.tipoId,
      dataHora: input.dataHora,
      criadoPor: profissionalId,
      status: 'agendado',
    },
    include: {
      paciente: { select: { id: true, nome: true, numeroProntuario: true } },
      profissional: { select: { id: true, nome: true } },
      tipo: { select: { id: true, nome: true, duracaoMin: true } },
    },
  });
}

export async function listarAgendamentos(filtros: ListarAgendamentosFiltros) {
  const where: Prisma.AgendamentoWhereInput = {};

  if (filtros.pacienteId) where.pacienteId = filtros.pacienteId;
  if (filtros.profissionalId) where.profissionalId = filtros.profissionalId;
  if (filtros.status) where.status = filtros.status;
  if (filtros.dataInicio || filtros.dataFim) {
    where.dataHora = {};
    if (filtros.dataInicio) where.dataHora.gte = filtros.dataInicio;
    if (filtros.dataFim) where.dataHora.lte = filtros.dataFim;
  }

  const [agendamentos, total] = await Promise.all([
    prisma.agendamento.findMany({
      where,
      orderBy: { dataHora: 'asc' },
      take: filtros.take,
      skip: filtros.skip,
      include: {
        paciente: { select: { id: true, nome: true, numeroProntuario: true } },
        profissional: { select: { id: true, nome: true } },
        tipo: { select: { id: true, nome: true, duracaoMin: true } },
      },
    }),
    prisma.agendamento.count({ where }),
  ]);

  return { agendamentos, total };
}

export async function atualizarStatusAgendamento(
  id: bigint,
  input: AtualizarStatusAgendamentoInput,
  profissionalId: bigint
) {
  const agendamento = await prisma.agendamento.findUnique({ where: { id } });
  if (!agendamento) throw new AppError(404, 'Agendamento não encontrado');

  const data: Prisma.AgendamentoUpdateInput = { status: input.status };

  if (input.status === 'faltou') {
    data.motivoFalta = input.motivoFalta ?? null;
    data.contatadoEm = input.contatadoEm ?? null;
    data.canalContato = input.canalContato ?? null;
  }

  return prisma.agendamento.update({
    where: { id },
    data,
    include: {
      paciente: { select: { id: true, nome: true, numeroProntuario: true } },
      profissional: { select: { id: true, nome: true } },
      tipo: { select: { id: true, nome: true, duracaoMin: true } },
    },
  });
}

export async function buscarAgendamento(id: bigint) {
  return prisma.agendamento.findUniqueOrThrow({
    where: { id },
    include: {
      paciente: { select: { id: true, nome: true, numeroProntuario: true } },
      profissional: { select: { id: true, nome: true } },
      tipo: { select: { id: true, nome: true, duracaoMin: true } },
    },
  });
}