import { Router } from 'express';
import { autenticar, exigirPerfil } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/async-handler';
import { jsonSafe } from '../../utils/json';
import { loginSchema, cadastrarProfissionalSchema } from './schema';
import { buscarPerfil, login, cadastrarProfissional, listarProfissionais } from './service';

// Rotas de autenticação: montado em /auth
export const authRouter = Router();

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const input = loginSchema.parse(req.body);
    res.json(jsonSafe(await login(input)));
  })
);

authRouter.get(
  '/me',
  autenticar,
  asyncHandler(async (req, res) => {
    res.json(jsonSafe(await buscarPerfil(req.profissional!.id)));
  })
);

// Rotas de profissionais: montado em /profissionais
export const profissionaisRouter = Router();

profissionaisRouter.use(autenticar);

profissionaisRouter.post(
  '/',
  exigirPerfil('admin'),
  asyncHandler(async (req, res) => {
    const input = cadastrarProfissionalSchema.parse(req.body);
    const profissional = await cadastrarProfissional(input);
    res.status(201).json(jsonSafe(profissional));
  })
);

profissionaisRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(jsonSafe(await listarProfissionais()));
  })
);