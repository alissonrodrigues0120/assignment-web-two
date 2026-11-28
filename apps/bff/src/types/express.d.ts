import type { PerfilAcesso } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      profissional?: {
        id: bigint;
        nome: string;
        perfil: PerfilAcesso;
      };
    }
  }
}

export {};
