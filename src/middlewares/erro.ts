import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/erros';
import { jsonSafe } from '../utils/json';

export function erroHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    return res
      .status(400)
      .json({ erro: 'Dados inválidos', detalhes: err.issues });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      erro: err.message,
      detalhes: err.detalhes === undefined ? undefined : jsonSafe(err.detalhes),
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res
        .status(409)
        .json({ erro: 'Registro duplicado', campos: err.meta?.target });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ erro: 'Registro não encontrado' });
    }
    if (err.code === 'P2003') {
      return res.status(400).json({ erro: 'Referência inválida' });
    }
  }

  console.error('[ERRO]', err);
  return res.status(500).json({ erro: 'Erro interno do servidor' });
}
