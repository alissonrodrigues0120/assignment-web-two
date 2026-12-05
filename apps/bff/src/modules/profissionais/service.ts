import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../client';
import { env } from '../../config/env';
import { AppError } from '../../utils/erros';
import type { LoginInput, CadastrarProfissionalInput } from './schema';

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

export async function listarProfissionais() {
  return prisma.profissional.findMany({
    where: { ativo: true },
    select: {
      id: true,
      nome: true,
      funcao: { select: { id: true, nome: true, atende: true } },
      perfilAcesso: true,
    },
    orderBy: { nome: 'asc' },
  });
}
