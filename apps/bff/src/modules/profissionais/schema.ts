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

export const listarProfissionaisSchema = z.object({
  // ?atende=true -> só quem realiza atendimentos (para a agenda)
  atende: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  // ?inativos=true -> inclui desativados (tela de administração)
  inativos: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

export const atualizarProfissionalSchema = z
  .object({
    nome: z.string().min(1).max(150).optional(),
    email: z.string().email().transform((v) => v.trim().toLowerCase()).optional(),
    senha: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').optional(),
    funcaoId: z.number().int().positive().optional(),
    perfilAcesso: z.enum(['recepcao', 'tecnico', 'coordenacao', 'admin']).optional(),
    registroConselho: z.string().max(30).nullish(),
    cns: z.string().length(15).nullish(),
    ativo: z.boolean().optional(),
  })
  .refine((dados) => Object.keys(dados).length > 0, 'Informe ao menos um campo para alterar');

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const turnoSchema = z
  .object({
    diaSemana: z.number().int().min(0).max(6), // 0 = domingo ... 6 = sábado
    inicio: z.string().regex(HHMM, 'Use o formato HH:MM'),
    fim: z.string().regex(HHMM, 'Use o formato HH:MM'),
  })
  .refine((t) => t.inicio < t.fim, { message: 'O fim do turno deve ser depois do início', path: ['fim'] });

// Escala semanal completa: substitui a anterior. Turnos do mesmo dia não podem se sobrepor.
export const definirDisponibilidadesSchema = z
  .object({ turnos: z.array(turnoSchema).max(50) })
  .superRefine(({ turnos }, ctx) => {
    turnos.forEach((a, i) => {
      turnos.forEach((b, j) => {
        if (j <= i || a.diaSemana !== b.diaSemana) return;
        if (a.inicio < b.fim && b.inicio < a.fim) {
          ctx.addIssue({
            code: 'custom',
            message: 'Há turnos sobrepostos no mesmo dia',
            path: ['turnos', j],
          });
        }
      });
    });
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type ListarProfissionaisFiltros = z.infer<typeof listarProfissionaisSchema>;
export type AtualizarProfissionalInput = z.infer<typeof atualizarProfissionalSchema>;
export type DefinirDisponibilidadesInput = z.infer<typeof definirDisponibilidadesSchema>;

export type CadastrarProfissionalInput = z.infer<typeof cadastrarProfissionalSchema>;
