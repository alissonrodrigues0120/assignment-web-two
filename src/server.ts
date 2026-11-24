import express from 'express';
import { prisma } from './client';
import { env } from './config/env';
import { erroHandler } from './middlewares/erro';
import { pacientesRouter } from './modules/pacientes/routes';
import { profissionaisRouter } from './modules/profissionais/routes';

const app = express();

app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', profissionaisRouter);
app.use('/pacientes', pacientesRouter);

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
