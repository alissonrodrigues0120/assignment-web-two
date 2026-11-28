import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../client';
import { autenticar, exigirPerfil } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/async-handler';
import { paraBigInt } from '../../utils/ids';
import { jsonSafe } from '../../utils/json';
import { acolhimentoSchema, listarPacientesSchema } from './schema';
import {
  buscarPaciente,
  listarPacientes,
  registrarAcolhimento,
  resumoPacientes,
} from './service';

export const pacientesRouter = Router();

// Lista de referência, sem dado de paciente: pode ser pública
// (a ficha de admissão precisa dela antes do login).
pacientesRouter.get(
  '/origens-encaminhamento',
  asyncHandler(async (_req, res) => {
    const origens = await prisma.origemEncaminhamento.findMany({
      orderBy: { nome: 'asc' },
    });
    res.json(jsonSafe(origens));
  })
);

// Daqui para baixo, tudo exige login.
pacientesRouter.use(autenticar);

pacientesRouter.get(
  '/resumo',
  asyncHandler(async (req, res) => {
    const situacao = z
      .enum(['estavel', 'atencao', 'crise'])
      .optional()
      .parse(req.query.situacao);
    res.json(jsonSafe(await resumoPacientes(situacao)));
  })
);

pacientesRouter.post(
  '/acolhimento',
  exigirPerfil('recepcao', 'tecnico', 'coordenacao', 'admin'),
  asyncHandler(async (req, res) => {
    const input = acolhimentoSchema.parse(req.body);
    const resultado = await registrarAcolhimento(
      input,
      req.profissional!.id
    );
    res.status(201).json(jsonSafe(resultado));
  })
);

pacientesRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const filtros = listarPacientesSchema.parse(req.query);
    res.json(jsonSafe(await listarPacientes(filtros)));
  })
);

pacientesRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const id = paraBigInt(Array.isArray(param) ? param[0] : param, 'pacienteId');
    res.json(jsonSafe(await buscarPaciente(id, req.profissional!.id)));
  })
);