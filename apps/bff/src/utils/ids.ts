import { AppError } from './erros';

export function paraBigInt(valor: string, campo = 'id'): bigint {
  try {
    return BigInt(valor);
  } catch {
    throw new AppError(400, `${campo} inválido`);
  }
}
