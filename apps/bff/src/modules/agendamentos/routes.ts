import { Router } from 'express';
import { autenticar, exigirPerfil } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/async-handler';
import { jsonSafe } from '../../utils/json';
import { paraBigInt } from '../../utils/ids';
import {
  criarAgendamentoSchema,
  listarAgendamentosSchema,
  atualizarStatusAgendamentoSchema,
  horariosSchema,
} from './schema';
import {
  criarAgendamento,
  listarAgendamentos,
  atualizarStatusAgendamento,
  buscarAgendamento,
  listarTipos,
  montarHorarios,
} from './service';

export const agendamentosRouter = Router();

agendamentosRouter.use(autenticar);

agendamentosRouter.post(
  '/',
  exigirPerfil('recepcao', 'tecnico', 'coordenacao', 'admin'),
  asyncHandler(async (req, res) => {
    const input = criarAgendamentoSchema.parse(req.body);
    const agendamento = await criarAgendamento(input, req.profissional!.id);
    res.status(201).json(jsonSafe(agendamento));
  })
);

agendamentosRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const filtros = listarAgendamentosSchema.parse(req.query);
    const resultado = await listarAgendamentos(filtros);
    res.json(jsonSafe(resultado));
  })
);

// Rotas fixas antes de '/:id' para não serem confundidas com um id.
agendamentosRouter.get(
  '/tipos',
  asyncHandler(async (_req, res) => {
    res.json(jsonSafe(await listarTipos()));
  })
);

// Grade do dia: GET /agendamentos/horarios?data=AAAA-MM-DD[&tipoId=N][&profissionalId=X]
agendamentosRouter.get(
  '/horarios',
  asyncHandler(async (req, res) => {
    const filtros = horariosSchema.parse(req.query);
    res.json(jsonSafe(await montarHorarios(filtros)));
  })
);

agendamentosRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const id = paraBigInt(Array.isArray(param) ? param[0] : param, 'agendamentoId');
    const agendamento = await buscarAgendamento(id);
    res.json(jsonSafe(agendamento));
  })
);

agendamentosRouter.patch(
  '/:id/status',
  exigirPerfil('recepcao', 'tecnico', 'coordenacao', 'admin'),
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const id = paraBigInt(Array.isArray(param) ? param[0] : param, 'agendamentoId');
    const input = atualizarStatusAgendamentoSchema.parse(req.body);
    const agendamento = await atualizarStatusAgendamento(id, input, req.profissional!.id);
    res.json(jsonSafe(agendamento));
  })
);