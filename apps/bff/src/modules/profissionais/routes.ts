import { Router } from 'express';
import { autenticar, exigirPerfil } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/async-handler';
import { jsonSafe } from '../../utils/json';
import { paraBigInt } from '../../utils/ids';
import {
  loginSchema,
  cadastrarProfissionalSchema,
  listarProfissionaisSchema,
  atualizarProfissionalSchema,
  definirDisponibilidadesSchema,
} from './schema';
import {
  buscarPerfil,
  login,
  cadastrarProfissional,
  listarProfissionais,
  listarFuncoes,
  atualizarProfissional,
  definirDisponibilidades,
} from './service';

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
  asyncHandler(async (req, res) => {
    const filtros = listarProfissionaisSchema.parse(req.query);
    res.json(jsonSafe(await listarProfissionais(filtros)));
  })
);

// Lista de referência para o formulário de cadastro.
profissionaisRouter.get(
  '/funcoes',
  asyncHandler(async (_req, res) => {
    res.json(jsonSafe(await listarFuncoes()));
  })
);

profissionaisRouter.patch(
  '/:id',
  exigirPerfil('admin'),
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const id = paraBigInt(Array.isArray(param) ? param[0] : param, 'profissionalId');
    const input = atualizarProfissionalSchema.parse(req.body);
    res.json(jsonSafe(await atualizarProfissional(id, input, req.profissional!.id)));
  })
);

// Escala semanal (substitui a anterior).
profissionaisRouter.put(
  '/:id/disponibilidades',
  exigirPerfil('admin'),
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const id = paraBigInt(Array.isArray(param) ? param[0] : param, 'profissionalId');
    const input = definirDisponibilidadesSchema.parse(req.body);
    res.json(jsonSafe(await definirDisponibilidades(id, input)));
  })
);