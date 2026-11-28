import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../client';
import { env } from '../../config/env';
import { AppError } from '../../utils/erros';
import type { LoginInput } from './schema';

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
