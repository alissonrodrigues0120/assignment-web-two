import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email().transform((valor) => valor.trim().toLowerCase()),
  senha: z.string().min(1, 'Informe a senha'),
});

export const cadastrarProfissionalSchema = z.object({
  nome: z.string().min(1).max(150),
  email: z.string().email().transform(v => v.trim().toLowerCase()),
  senha: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
  funcaoId: z.number().int().positive(),
  perfilAcesso: z.enum(['recepcao', 'tecnico', 'coordenacao', 'admin']),
  registroConselho: z.string().max(30).optional(),
  cns: z.string().length(15).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export type CadastrarProfissionalInput = z.infer<typeof cadastrarProfissionalSchema>;
