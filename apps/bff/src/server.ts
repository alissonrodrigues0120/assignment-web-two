import cors from 'cors';
import express from 'express';
import { prisma } from './client';
import { env } from './config/env';
import { erroHandler } from './middlewares/erro';
import { pacientesRouter } from './modules/pacientes/routes';
import { authRouter, profissionaisRouter } from './modules/profissionais/routes';
import { agendamentosRouter } from './modules/agendamentos/routes';

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? 'http://localhost:5173',
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/', (_req, res) => {
  res.json({ nome: 'API do CAPS', status: 'ok' });
});

app.use('/auth', authRouter);
app.use('/profissionais', profissionaisRouter);
app.use('/pacientes', pacientesRouter);
app.use('/agendamentos', agendamentosRouter);

app.use(erroHandler);

const server = app.listen(env.port, () => {
  console.log(`🚀 API do CAPS rodando em http://localhost:${env.port}`);
});

function encerrar() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
