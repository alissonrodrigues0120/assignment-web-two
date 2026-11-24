import type { PerfilAcesso } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/erros';

interface DadosToken {
  sub: string;
  nome: string;
  perfil: PerfilAcesso;
}

export function autenticar(req: Request, _res: Response, next: NextFunction) {
  const cabecalho = req.headers.authorization;
  if (!cabecalho?.startsWith('Bearer ')) {
    return next(new AppError(401, 'Token de acesso ausente'));
  }

  try {
    const payload = jwt.verify(cabecalho.slice(7), env.jwtSecret) as DadosToken;
    req.profissional = {
      id: BigInt(payload.sub),
      nome: payload.nome,
      perfil: payload.perfil,
    };
    return next();
  } catch {
    return next(new AppError(401, 'Token inválido ou expirado'));
  }
}

export function exigirPerfil(...perfis: PerfilAcesso[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.profissional) {
      return next(new AppError(401, 'Autenticação necessária'));
    }
    if (!perfis.includes(req.profissional.perfil)) {
      return next(new AppError(403, 'Sem permissão para esta operação'));
    }
    return next();
  };
}
