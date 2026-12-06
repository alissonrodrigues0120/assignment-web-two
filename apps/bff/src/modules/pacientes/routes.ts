import { Router } from 'express';
import { autenticar, exigirPerfil } from '../../middlewares/auth';
import { asyncHandler } from '../../utils/async-handler';
import { paraBigInt } from '../../utils/ids';
import { jsonSafe } from '../../utils/json';
import {
  acolhimentoSchema,
  atualizarPacienteSchema,
  listarPacientesSchema,
  resumoPacientesSchema,
  avaliacaoEquipeSchema,
  evolucaoClinicaSchema,
  listarEvolucoesSchema,
} from './schema';
import {
  atualizarPaciente,
  buscarPaciente,
  listarOrigens,
  listarPacientes,
  registrarAcolhimento,
  resumoPacientes,
  registrarAvaliacaoEquipe,
  registrarEvolucaoClinica,
  listarEvolucoesClinicas,
} from './service';

export const pacientesRouter = Router();

// Lista de referência, sem dado de paciente: pode ser pública
// (a ficha de admissão precisa dela antes do login).
pacientesRouter.get(
  '/origens-encaminhamento',
  asyncHandler(async (_req, res) => {
    res.json(jsonSafe(await listarOrigens()));
  })
);

// Daqui para baixo, tudo exige login.
pacientesRouter.use(autenticar);

pacientesRouter.get(
  '/resumo',
  asyncHandler(async (req, res) => {
    const { situacao } = resumoPacientesSchema.parse(req.query);
    res.json(jsonSafe(await resumoPacientes(situacao)));
  })
);

// Cadastro de paciente: só recepção (e coordenação/admin). Técnicos editam, mas não cadastram.
pacientesRouter.post(
  '/acolhimento',
  exigirPerfil('recepcao', 'coordenacao', 'admin'),
  asyncHandler(async (req, res) => {
    const input = acolhimentoSchema.parse(req.body);
    const resultado = await registrarAcolhimento(input, req.profissional!.id);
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

pacientesRouter.patch(
  '/:id',
  exigirPerfil('recepcao', 'tecnico', 'coordenacao', 'admin'),
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const id = paraBigInt(Array.isArray(param) ? param[0] : param, 'pacienteId');
    const input = atualizarPacienteSchema.parse(req.body);
    const paciente = await atualizarPaciente(id, input, req.profissional!.id);
    res.json(jsonSafe(paciente));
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

// Avaliação de equipe (PacienteSituacao)
pacientesRouter.post(
  '/:id/avaliacoes',
  exigirPerfil('tecnico', 'coordenacao', 'admin'),
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const id = paraBigInt(Array.isArray(param) ? param[0] : param, 'pacienteId');
    const input = avaliacaoEquipeSchema.parse(req.body);
    const avaliacao = await registrarAvaliacaoEquipe(id, input, req.profissional!.id);
    res.status(201).json(jsonSafe(avaliacao));
  })
);

// Evoluções clínicas (Atendimento)
pacientesRouter.post(
  '/:id/evolucoes',
  exigirPerfil('tecnico', 'coordenacao', 'admin'),
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const id = paraBigInt(Array.isArray(param) ? param[0] : param, 'pacienteId');
    const input = evolucaoClinicaSchema.parse(req.body);
    const evolucao = await registrarEvolucaoClinica(id, input, req.profissional!.id);
    res.status(201).json(jsonSafe(evolucao));
  })
);

pacientesRouter.get(
  '/:id/evolucoes',
  asyncHandler(async (req, res) => {
    const param = req.params.id;
    const id = paraBigInt(Array.isArray(param) ? param[0] : param, 'pacienteId');
    const filtros = listarEvolucoesSchema.parse(req.query);
    const resultado = await listarEvolucoesClinicas(id, filtros, req.profissional!.id);
    res.json(jsonSafe(resultado));
  })
);