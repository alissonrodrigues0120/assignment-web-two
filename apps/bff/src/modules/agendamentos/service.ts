import { prisma } from '../../client';
import { AppError } from '../../utils/erros';
import {
  INTERVALO_AGENDA_MIN,
  diaSemanaLocal,
  hhmm,
  instanteLocal,
  minutosDeTime,
  minutosLocais,
  somarMinutos,
  sobrepoe,
} from '../../utils/horario';
import type { Prisma, StatusAgendamento } from '@prisma/client';
import type {
  CriarAgendamentoInput,
  ListarAgendamentosFiltros,
  AtualizarStatusAgendamentoInput,
  HorariosFiltros,
} from './schema';

// Status que ocupam o horário do profissional/paciente.
const STATUS_QUE_OCUPAM: StatusAgendamento[] = ['agendado', 'confirmado', 'realizado'];

// Nenhum atendimento dura mais que isso; usado para buscar agendamentos que
// começaram antes do intervalo consultado e ainda estão em andamento.
const DURACAO_MAXIMA_MIN = 12 * 60;

const incluirRelacoes = {
  paciente: { select: { id: true, nome: true, numeroProntuario: true } },
  profissional: { select: { id: true, nome: true } },
  tipo: { select: { id: true, nome: true, duracaoMin: true } },
} satisfies Prisma.AgendamentoInclude;

export async function listarTipos() {
  return prisma.tipoAtendimento.findMany({
    orderBy: { nome: 'asc' },
    include: { funcao: { select: { id: true, nome: true } } },
  });
}

/**
 * Grade de horários de um dia, em blocos de INTERVALO_AGENDA_MIN.
 * Em cada bloco entram os profissionais cuja escala cobre o atendimento inteiro
 * (duração do tipo, ou um bloco se não houver tipo). "disponivel" diz se o
 * profissional está livre e o horário ainda não passou.
 */
export async function montarHorarios({ data, tipoId, profissionalId }: HorariosFiltros) {
  const tipo = tipoId
    ? await prisma.tipoAtendimento.findUnique({ where: { id: tipoId } })
    : null;
  if (tipoId && !tipo) throw new AppError(404, 'Tipo de atendimento não encontrado');

  const duracao = tipo?.duracaoMin ?? INTERVALO_AGENDA_MIN;
  // Dia da semana da data do calendário (meio-dia UTC evita virar o dia).
  const diaSemana = new Date(`${data}T12:00:00Z`).getUTCDay();

  const profissionais = await prisma.profissional.findMany({
    where: {
      ativo: true,
      funcao: { atende: true },
      ...(tipo?.funcaoId ? { funcaoId: tipo.funcaoId } : {}),
      ...(profissionalId ? { id: profissionalId } : {}),
    },
    select: {
      id: true,
      nome: true,
      funcao: { select: { nome: true } },
      disponibilidades: { where: { diaSemana } },
    },
    orderBy: { nome: 'asc' },
  });

  const inicioDia = instanteLocal(data, 0);
  const fimDia = instanteLocal(data, 24 * 60);
  const ocupados = await prisma.agendamento.findMany({
    where: {
      profissionalId: { in: profissionais.map((p) => p.id) },
      status: { in: STATUS_QUE_OCUPAM },
      dataHora: { gte: somarMinutos(inicioDia, -DURACAO_MAXIMA_MIN), lt: fimDia },
    },
    select: { profissionalId: true, dataHora: true, tipo: { select: { duracaoMin: true } } },
  });

  const agora = new Date();
  const grade = new Map<
    number,
    { id: bigint; nome: string; funcao: string; disponivel: boolean }[]
  >();

  for (const prof of profissionais) {
    const delesOcupados = ocupados.filter((a) => a.profissionalId === prof.id);
    for (const turno of prof.disponibilidades) {
      const fimTurno = minutosDeTime(turno.horaFim);
      for (let m = minutosDeTime(turno.horaInicio); m + duracao <= fimTurno; m += INTERVALO_AGENDA_MIN) {
        const inicio = instanteLocal(data, m);
        const fim = somarMinutos(inicio, duracao);
        const livre = !delesOcupados.some((a) =>
          sobrepoe(inicio, fim, a.dataHora, somarMinutos(a.dataHora, a.tipo.duracaoMin))
        );
        const lista = grade.get(m) ?? [];
        lista.push({
          id: prof.id,
          nome: prof.nome,
          funcao: prof.funcao.nome,
          disponivel: livre && inicio > agora,
        });
        grade.set(m, lista);
      }
    }
  }

  return {
    data,
    intervaloMin: INTERVALO_AGENDA_MIN,
    duracaoMin: duracao,
    horarios: [...grade.entries()]
      .sort(([a], [b]) => a - b)
      .map(([minutos, lista]) => ({
        hora: hhmm(minutos),
        dataHora: instanteLocal(data, minutos).toISOString(),
        profissionais: lista,
      })),
  };
}

export async function criarAgendamento(input: CriarAgendamentoInput, criadoPor: bigint) {
  if (input.dataHora.getTime() <= Date.now()) {
    throw new AppError(400, 'Não é possível agendar em data/horário que já passou');
  }

  const [paciente, profissional, tipo] = await Promise.all([
    prisma.paciente.findUnique({ where: { id: input.pacienteId } }),
    prisma.profissional.findUnique({
      where: { id: input.profissionalId, ativo: true },
      include: { funcao: true },
    }),
    prisma.tipoAtendimento.findUnique({ where: { id: input.tipoId }, include: { funcao: true } }),
  ]);

  if (!paciente) throw new AppError(404, 'Paciente não encontrado');
  if (!profissional) throw new AppError(404, 'Profissional não encontrado ou inativo');
  if (!tipo) throw new AppError(404, 'Tipo de atendimento não encontrado');

  if (!profissional.funcao.atende) {
    throw new AppError(400, `${profissional.funcao.nome} não realiza atendimentos`);
  }
  if (tipo.funcao && tipo.funcaoId !== profissional.funcaoId) {
    throw new AppError(400, `${tipo.nome} é realizado por ${tipo.funcao.nome}`);
  }

  // O atendimento inteiro precisa caber num turno da escala do profissional.
  const inicioMin = minutosLocais(input.dataHora);
  const fimMin = inicioMin + tipo.duracaoMin;
  const turnos = await prisma.disponibilidadeProfissional.findMany({
    where: { profissionalId: profissional.id, diaSemana: diaSemanaLocal(input.dataHora) },
  });
  const naEscala = turnos.some(
    (t) => minutosDeTime(t.horaInicio) <= inicioMin && fimMin <= minutosDeTime(t.horaFim)
  );
  if (!naEscala) {
    throw new AppError(
      400,
      `${profissional.nome} não atende neste horário (${hhmm(inicioMin)}–${hhmm(fimMin % (24 * 60))})`
    );
  }

  const inicio = input.dataHora;
  const fim = somarMinutos(inicio, tipo.duracaoMin);

  return prisma.$transaction(async (tx) => {
    // Serializa agendamentos do mesmo profissional: dois pedidos simultâneos
    // para o mesmo horário não passam os dois pela checagem de conflito.
    // ($executeRaw: a função retorna void, que o $queryRaw não consegue ler.)
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${profissional.id})`;

    const proximos = await tx.agendamento.findMany({
      where: {
        OR: [{ profissionalId: profissional.id }, { pacienteId: paciente.id }],
        status: { in: STATUS_QUE_OCUPAM },
        dataHora: { gte: somarMinutos(inicio, -DURACAO_MAXIMA_MIN), lt: fim },
      },
      include: { tipo: { select: { duracaoMin: true } } },
    });
    const conflitos = proximos.filter((a) =>
      sobrepoe(inicio, fim, a.dataHora, somarMinutos(a.dataHora, a.tipo.duracaoMin))
    );
    if (conflitos.some((a) => a.profissionalId === profissional.id)) {
      throw new AppError(409, `${profissional.nome} já tem atendimento neste horário`);
    }
    if (conflitos.some((a) => a.pacienteId === paciente.id)) {
      throw new AppError(409, 'O paciente já tem outro atendimento neste horário');
    }

    return tx.agendamento.create({
      data: {
        pacienteId: paciente.id,
        profissionalId: profissional.id,
        tipoId: tipo.id,
        dataHora: inicio,
        sala: input.sala || undefined,
        observacao: input.observacao || undefined,
        criadoPor,
        status: 'agendado',
      },
      include: incluirRelacoes,
    });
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