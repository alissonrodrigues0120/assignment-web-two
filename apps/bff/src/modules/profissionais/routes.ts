import { Router } from 'express';
import { autenticar } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/async-handler';
import { jsonSafe } from '../../utils/json';
import { loginSchema } from './schema';
import { buscarPerfil, login } from './service';

export const profissionaisRouter = Router();

profissionaisRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const input = loginSchema.parse(req.body);
    res.json(jsonSafe(await login(input)));
  })
);

profissionaisRouter.get(
  '/me',
  autenticar,
  asyncHandler(async (req, res) => {
    res.json(jsonSafe(await buscarPerfil(req.profissional!.id)));
  })
);
