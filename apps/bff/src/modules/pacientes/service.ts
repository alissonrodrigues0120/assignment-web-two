import type { EstadoPaciente, Prisma } from '@prisma/client';
import { prisma } from '../../client';
import { AppError } from '../../utils/erros';
import { paraBigInt } from '../../utils/ids';
import type { AcolhimentoInput, AvaliacaoEquipeInput, EvolucaoClinicaInput, ListarEvolucoesFiltros } from './schema';

type Transacao = Prisma.TransactionClient;

// A sequence é criada na migration add_auth_profissional.
async function gerarNumeroProntuario(tx: Transacao): Promise<string> {
  const linhas = await tx.$queryRaw<Array<{ prox: bigint }>>`
    SELECT nextval('seq_numero_prontuario') AS prox
  `;
  return `P${String(linhas[0].prox).padStart(6, '0')}`;
}

export async function registrarAcolhimento(
  input: AcolhimentoInput,
  profissionalId: bigint
) {
  const origem = await prisma.origemEncaminhamento.findUnique({
    where: { id: input.origemId },
  });
  if (!origem) {
    throw new AppError(404, 'Origem de encaminhamento não encontrada');
  }
  if (origem.exigeDocumento && !input.encaminhamentoDoc) {
    throw new AppError(
      400,
      `Encaminhamento via ${origem.nome} exige documento de encaminhamento`
    );
  }

  const equipeIds = [
    ...new Set([
      profissionalId,
      ...input.equipeIds.map((id) => paraBigInt(id, 'equipeId')),
    ]),
  ];

  let pacienteId!: bigint;

  await prisma.$transaction(async (tx) => {
    const equipe = await tx.profissional.findMany({
      where: { id: { in: equipeIds }, ativo: true },
      select: { id: true },
    });
    if (equipe.length !== equipeIds.length) {
      throw new AppError(400, 'A equipe do PTS contém profissional inválido');
    }

    const numeroProntuario =
      input.numeroProntuario ?? (await gerarNumeroProntuario(tx));

    const paciente = await tx.paciente.create({
      data: {
        numeroProntuario,
        cns: input.cns,
        cpf: input.cpf,
        nome: input.nome,
        nomeSocial: input.nomeSocial,
        dataNascimento: input.dataNascimento,
        filiacao: input.filiacao,
        identidadeGenero: input.identidadeGenero,
        etniaCor: input.etniaCor,
        endereco: input.endereco,
        bairro: input.bairro,
        cidade: input.cidade,
        uf: input.uf,
        telefone: input.telefone,
        escolaridadeNivel: input.escolaridadeNivel,
        escolaridadeSituacao: input.escolaridadeSituacao,
        estadoCivil: input.estadoCivil,
        conjuge: input.conjuge,
        temFilhos: input.temFilhos,
        qtdFilhos: input.qtdFilhos,
        gestacoes: input.gestacoes,
        partos: input.partos,
        abortos: input.abortos,
        profissao: input.profissao,
        situacaoOcupacional: input.situacaoOcupacional,
        rendaFamiliar: input.rendaFamiliar,
        resideCom: input.resideCom,
        idExternoPrefeitura: input.idExternoPrefeitura,
        responsaveis: { create: input.responsaveis },
        outrasRendas: { create: input.outrasRendas },
      },
    });
    pacienteId = paciente.id;

    await tx.admissao.create({
      data: {
        pacienteId: paciente.id,
        dataAdmissao: input.dataAdmissao ?? new Date(),
        origemId: input.origemId,
        encaminhamentoDoc: input.encaminhamentoDoc,
        queixaPrincipal: input.queixaPrincipal,
        diagnostico: input.diagnostico,
        comorbidades: input.comorbidades,
        observacoes: input.observacoes,
        profissionalId,
        elegivel: input.elegivel,
        motivoInelegivel: input.motivoInelegivel,
      },
    });

    await tx.pacienteStatusTratamento.create({
      data: {
        pacienteId: paciente.id,
        status: input.elegivel === false ? 'transferido' : 'em_acompanhamento',
        observacao:
          input.elegivel === false
            ? input.motivoInelegivel ?? 'Encaminhado a outro serviço'
            : undefined,
        profissionalId,
      },
    });

    if (input.crises.length > 0) {
      await tx.historicoCrise.createMany({
        data: input.crises.map((crise) => ({
          ...crise,
          pacienteId: paciente.id,
          registradoPor: profissionalId,
        })),
      });
    }

    if (input.familia.length > 0) {
      await tx.historicoFamiliar.createMany({
        data: input.familia.map((item) => ({
          ...item,
          pacienteId: paciente.id,
          registradoPor: profissionalId,
        })),
      });
    }

    // Medicamentos em uso: reaproveita o catálogo pelo nome + concentração + forma.
    for (const item of input.medicamentos) {
      let medicamento = await tx.medicamento.findFirst({
        where: {
          nome: { equals: item.nome, mode: 'insensitive' },
          concentracao: item.concentracao ?? null,
          forma: item.forma ?? null,
        },
      });
      if (!medicamento) {
        medicamento = await tx.medicamento.create({
          data: {
            nome: item.nome,
            concentracao: item.concentracao,
            forma: item.forma,
          },
        });
      }
      await tx.pacienteMedicamento.create({
        data: {
          pacienteId: paciente.id,
          medicamentoId: medicamento.id,
          posologia: item.posologia,
          dataInicio: item.dataInicio,
          prescritorId: profissionalId,
        },
      });
    }

    if (input.estado) {
      await tx.pacienteSituacao.create({
        data: {
          pacienteId: paciente.id,
          estado: input.estado,
          profissionalId,
          justificativa: input.justificativa,
          retornoSugeridoEm: input.retornoSugeridoEm,
        },
      });
    }

    await tx.pts.create({
      data: {
        pacienteId: paciente.id,
        objetivos: input.objetivos,
        equipe: {
          create: equipeIds.map((id) => ({ profissionalId: id })),
        },
      },
    });

    await tx.logAcessoProntuario.create({
      data: { profissionalId, pacienteId: paciente.id, acao: 'criou' },
    });
  });

  // O ID recém-criado é buscado fora da transação apenas para devolver o prontuário completo.
  const paciente = await prisma.paciente.findUniqueOrThrow({
    where: { id: pacienteId },
    include: {
      responsaveis: true,
      outrasRendas: true,
      admissoes: { include: { origem: true } },
      statusTratamentos: true,
      historicoCrises: true,
      historicoFamiliar: true,
      medicamentos: { include: { medicamento: true } },
      situacoes: { orderBy: { dataAvaliacao: 'desc' }, take: 1 },
      pts: {
        where: { ativo: true },
        include: {
          equipe: { include: { profissional: { select: { id: true, nome: true } } } },
        },
      },
    },
  });

  return paciente;
}

export async function listarPacientes({
  nome,
  take,
  skip,
}: {
  nome?: string;
  take: number;
  skip: number;
}) {
  return prisma.paciente.findMany({
    where: nome ? { nome: { contains: nome, mode: 'insensitive' } } : undefined,
    orderBy: { criadoEm: 'desc' },
    take,
    skip,
    select: {
      id: true,
      numeroProntuario: true,
      nome: true,
      nomeSocial: true,
      dataNascimento: true,
      criadoEm: true,
    },
  });
}

export async function buscarPaciente(id: bigint, profissionalId: bigint) {
  const paciente = await prisma.paciente.findUniqueOrThrow({
    where: { id },
    include: {
      responsaveis: true,
      admissoes: { include: { origem: true }, orderBy: { criadoEm: 'desc' } },
      statusTratamentos: { orderBy: { dataInicio: 'desc' } },
      historicoCrises: true,
      historicoFamiliar: true,
      medicamentos: { include: { medicamento: true } },
      situacoes: { orderBy: { dataAvaliacao: 'desc' }, take: 5 },
      pts: {
        where: { ativo: true },
        include: {
          equipe: { include: { profissional: { select: { id: true, nome: true } } } },
          atualizacoes: { orderBy: { dataRegistro: 'desc' } },
        },
      },
      agendamentos: {
        where: { status: { in: ['agendado', 'confirmado'] } },
        orderBy: { dataHora: 'asc' },
      },
    },
  });

  // Toda leitura de prontuário é auditada (LGPD).
  await prisma.logAcessoProntuario.create({
    data: { profissionalId, pacienteId: id, acao: 'visualizou' },
  });

  return paciente;
}

export async function listarOrigens() {
  return prisma.origemEncaminhamento.findMany({
    orderBy: { nome: 'asc' },
  });
}

export async function resumoPacientes(situacao?: EstadoPaciente) {
  return prisma.vResumoPaciente.findMany({
    where: situacao ? { situacaoAtual: situacao } : undefined,
    orderBy: { nome: 'asc' },
  });
}

export async function registrarAvaliacaoEquipe(
  pacienteId: bigint,
  input: AvaliacaoEquipeInput,
  profissionalId: bigint
) {
  const paciente = await prisma.paciente.findUnique({ where: { id: pacienteId } });
  if (!paciente) throw new AppError(404, 'Paciente não encontrado');

  const situacao = await prisma.pacienteSituacao.create({
    data: {
      pacienteId,
      estado: input.estado,
      profissionalId,
      justificativa: input.justificativa,
      retornoSugeridoEm: input.retornoSugeridoEm,
    },
    include: {
      profissional: { select: { id: true, nome: true } },
    },
  });

  await prisma.logAcessoProntuario.create({
    data: { profissionalId, pacienteId, acao: 'criou' },
  });

  return situacao;
}

export async function registrarEvolucaoClinica(
  pacienteId: bigint,
  input: EvolucaoClinicaInput,
  profissionalId: bigint
) {
  const paciente = await prisma.paciente.findUnique({ where: { id: pacienteId } });
  if (!paciente) throw new AppError(404, 'Paciente não encontrado');

  const tipo = await prisma.tipoAtendimento.findUnique({ where: { id: input.tipoId } });
  if (!tipo) throw new AppError(404, 'Tipo de atendimento não encontrado');

  if (input.agendamentoId) {
    const agendamento = await prisma.agendamento.findUnique({
      where: { id: input.agendamentoId },
    });
    if (!agendamento) throw new AppError(404, 'Agendamento não encontrado');
    if (agendamento.pacienteId !== pacienteId) throw new AppError(400, 'Agendamento não pertence a este paciente');
    if (agendamento.status === 'realizado') throw new AppError(400, 'Agendamento já realizado');
  }

  const evolucao = await prisma.atendimento.create({
    data: {
      pacienteId,
      profissionalId,
      tipoId: input.tipoId,
      evolucao: input.evolucao,
      agendamentoId: input.agendamentoId,
    },
    include: {
      profissional: { select: { id: true, nome: true } },
      tipo: { select: { id: true, nome: true } },
      agendamento: { select: { id: true, dataHora: true, status: true } },
    },
  });

  if (input.agendamentoId) {
    await prisma.agendamento.update({
      where: { id: input.agendamentoId },
      data: { status: 'realizado' },
    });
  }

  await prisma.logAcessoProntuario.create({
    data: { profissionalId, pacienteId, acao: 'criou' },
  });

  return evolucao;
}

export async function listarEvolucoesClinicas(
  pacienteId: bigint,
  filtros: ListarEvolucoesFiltros,
  profissionalId: bigint
) {
  const paciente = await prisma.paciente.findUnique({ where: { id: pacienteId } });
  if (!paciente) throw new AppError(404, 'Paciente não encontrado');

  const [evolucoes, total] = await Promise.all([
    prisma.atendimento.findMany({
      where: { pacienteId },
      orderBy: { dataHora: 'desc' },
      take: filtros.take,
      skip: filtros.skip,
      include: {
        profissional: { select: { id: true, nome: true } },
        tipo: { select: { id: true, nome: true } },
        agendamento: { select: { id: true, dataHora: true, status: true } },
      },
    }),
    prisma.atendimento.count({ where: { pacienteId } }),
  ]);

  await prisma.logAcessoProntuario.create({
    data: { profissionalId, pacienteId, acao: 'visualizou' },
  });

  return { evolucoes, total };
}
