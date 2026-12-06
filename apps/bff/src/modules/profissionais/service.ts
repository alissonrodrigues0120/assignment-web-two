import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../client';
import { env } from '../../config/env';
import { AppError } from '../../utils/erros';
import { hhmm, minutosDeTime, timeDeHhmm } from '../../utils/horario';
import type { Prisma } from '@prisma/client';
import type {
  LoginInput,
  CadastrarProfissionalInput,
  ListarProfissionaisFiltros,
  AtualizarProfissionalInput,
  DefinirDisponibilidadesInput,
} from './schema';

export async function login({ email, senha }: LoginInput) {
  const profissional = await prisma.profissional.findUnique({
    where: { email },
    include: { funcao: true },
  });

  if (!profissional || !profissional.ativo || !profissional.senhaHash) {
    throw new AppError(401, 'Credenciais inválidas');
  }

  const senhaCorreta = await bcrypt.compare(senha, profissional.senhaHash);
  if (!senhaCorreta) {
    throw new AppError(401, 'Credenciais inválidas');
  }

  await prisma.profissional.update({
    where: { id: profissional.id },
    data: { ultimoAcessoEm: new Date() },
  });

  const token = jwt.sign(
    {
      sub: profissional.id.toString(),
      nome: profissional.nome,
      perfil: profissional.perfilAcesso,
    },
    env.jwtSecret,
    { expiresIn: '8h' }
  );

  return {
    token,
    profissional: {
      id: profissional.id,
      nome: profissional.nome,
      perfil: profissional.perfilAcesso,
      funcao: profissional.funcao.nome,
    },
  };
}


export async function cadastrarProfissional(input: CadastrarProfissionalInput) {
  const existe = await prisma.profissional.findUnique({ where: { email: input.email } });
  if (existe) throw new AppError(409, 'E-mail já cadastrado');

  const funcao = await prisma.funcaoProfissional.findUnique({ where: { id: input.funcaoId } });
  if (!funcao) throw new AppError(404, 'Função não encontrada');

  const senhaHash = await bcrypt.hash(input.senha, 10);

  return prisma.profissional.create({
    data: {
      nome: input.nome,
      email: input.email,
      senhaHash,
      funcaoId: input.funcaoId,
      perfilAcesso: input.perfilAcesso,
      registroConselho: input.registroConselho,
      cns: input.cns,
    },
    select: { id: true, nome: true, email: true, perfilAcesso: true, funcao: { select: { nome: true } } },
  });
}

export async function buscarPerfil(id: bigint) {
  return prisma.profissional.findUniqueOrThrow({
    where: { id },
    select: {
      id: true,
      nome: true,
      email: true,
      perfilAcesso: true,
      ativo: true,
      funcao: { select: { nome: true } },
    },
  });
}

const selecaoProfissional = {
  id: true,
  nome: true,
  email: true,
  perfilAcesso: true,
  registroConselho: true,
  cns: true,
  ativo: true,
  funcao: { select: { id: true, nome: true, atende: true } },
  disponibilidades: {
    select: { diaSemana: true, horaInicio: true, horaFim: true },
    orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }],
  },
} satisfies Prisma.ProfissionalSelect;

type ProfissionalSelecionado = Prisma.ProfissionalGetPayload<{ select: typeof selecaoProfissional }>;

// Colunas TIME viram "HH:MM" para o front (sem data nem fuso).
function formatarProfissional({ disponibilidades, ...resto }: ProfissionalSelecionado) {
  return {
    ...resto,
    turnos: disponibilidades.map((d) => ({
      diaSemana: d.diaSemana,
      inicio: hhmm(minutosDeTime(d.horaInicio)),
      fim: hhmm(minutosDeTime(d.horaFim)),
    })),
  };
}

export async function listarProfissionais(filtros: ListarProfissionaisFiltros = {}) {
  const where: Prisma.ProfissionalWhereInput = {};
  if (!filtros.inativos) where.ativo = true;
  if (filtros.atende !== undefined) where.funcao = { atende: filtros.atende };

  const profissionais = await prisma.profissional.findMany({
    where,
    select: selecaoProfissional,
    orderBy: { nome: 'asc' },
  });
  return profissionais.map(formatarProfissional);
}

export async function listarFuncoes() {
  return prisma.funcaoProfissional.findMany({ orderBy: { nome: 'asc' } });
}

export async function atualizarProfissional(
  id: bigint,
  input: AtualizarProfissionalInput,
  quemAlteraId: bigint
) {
  const existente = await prisma.profissional.findUnique({ where: { id } });
  if (!existente) throw new AppError(404, 'Profissional não encontrado');

  // Evita que o admin se tranque fora do sistema.
  if (id === quemAlteraId) {
    if (input.ativo === false) throw new AppError(400, 'Você não pode desativar a própria conta');
    if (input.perfilAcesso && input.perfilAcesso !== existente.perfilAcesso) {
      throw new AppError(400, 'Você não pode alterar o próprio perfil de acesso');
    }
  }

  if (input.email && input.email !== existente.email) {
    const emUso = await prisma.profissional.findUnique({ where: { email: input.email } });
    if (emUso) throw new AppError(409, 'E-mail já cadastrado');
  }

  if (input.funcaoId !== undefined) {
    const funcao = await prisma.funcaoProfissional.findUnique({ where: { id: input.funcaoId } });
    if (!funcao) throw new AppError(404, 'Função não encontrada');
  }

  const profissional = await prisma.profissional.update({
    where: { id },
    data: {
      nome: input.nome,
      email: input.email,
      senhaHash: input.senha ? await bcrypt.hash(input.senha, 10) : undefined,
      funcaoId: input.funcaoId,
      perfilAcesso: input.perfilAcesso,
      registroConselho: input.registroConselho,
      cns: input.cns,
      ativo: input.ativo,
    },
    select: selecaoProfissional,
  });
  return formatarProfissional(profissional);
}

// Substitui a escala semanal inteira do profissional.
export async function definirDisponibilidades(id: bigint, input: DefinirDisponibilidadesInput) {
  const existente = await prisma.profissional.findUnique({
    where: { id },
    include: { funcao: true },
  });
  if (!existente) throw new AppError(404, 'Profissional não encontrado');
  if (input.turnos.length > 0 && !existente.funcao.atende) {
    throw new AppError(400, `A função ${existente.funcao.nome} não realiza atendimentos`);
  }

  await prisma.$transaction([
    prisma.disponibilidadeProfissional.deleteMany({ where: { profissionalId: id } }),
    prisma.disponibilidadeProfissional.createMany({
      data: input.turnos.map((t) => ({
        profissionalId: id,
        diaSemana: t.diaSemana,
        horaInicio: timeDeHhmm(t.inicio),
        horaFim: timeDeHhmm(t.fim),
      })),
    }),
  ]);

  const profissional = await prisma.profissional.findUniqueOrThrow({
    where: { id },
    select: selecaoProfissional,
  });
  return formatarProfissional(profissional);
}
