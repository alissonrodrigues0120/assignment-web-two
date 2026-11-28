const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
require('dotenv').config();
const bcrypt = require('bcryptjs');

// Configura o pool de conexão do pg para o Docker (porta 5432)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://postgres:sua_senha_aqui@localhost:5432/caps_quixada?schema=public",
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  // 1. Funções Profissionais
  const funcoes = [
    { nome: 'Psicólogo(a)', atende: true },
    { nome: 'Psiquiatra', atende: true },
    { nome: 'Enfermeiro(a)', atende: false },
    { nome: 'Recepção', atende: false },
    { nome: 'Coordenação', atende: false },
  ];

  for (const f of funcoes) {
    await prisma.funcaoProfissional.upsert({
      where: { nome: f.nome },
      update: {},
      create: f,
    });
  }

  // 2. Origens de Encaminhamento
  const origens = [
    { nome: 'Atenção Primária (UBS)', exigeDocumento: true },
    { nome: 'Justiça', exigeDocumento: true },
    { nome: 'Hospital', exigeDocumento: false },
    { nome: 'UPA', exigeDocumento: false },
    { nome: 'CRAS', exigeDocumento: false },
    { nome: 'Demanda espontânea', exigeDocumento: false },
    { nome: 'Outro', exigeDocumento: false },
  ];

  for (const o of origens) {
    await prisma.origemEncaminhamento.upsert({
      where: { nome: o.nome },
      update: {},
      create: o,
    });
  }

  // 3. Tipos de Atendimento
  const tiposAtendimento = [
    { nome: 'Consulta psiquiátrica', duracaoMin: 30 },
    { nome: 'Atendimento psicológico', duracaoMin: 50 },
    { nome: 'Acolhimento', duracaoMin: 30 },
    { nome: 'Atendimento em grupo', duracaoMin: 60 },
    { nome: 'Oficina', duracaoMin: 60 },
    { nome: 'Visita domiciliar', duracaoMin: 60 },
  ];

  for (const t of tiposAtendimento) {
    await prisma.tipoAtendimento.upsert({
      where: { nome: t.nome },
      update: {},
      create: t,
    });
  }

  // 4. Profissionais de exemplo para testar login/perfis (senha: caps123456)
  const senhaHash = bcrypt.hashSync('caps123456', 10);
  const profissionais = [
    {
      nome: 'Ana Recepção',
      email: 'recepcao@caps.local',
      perfilAcesso: 'recepcao',
      funcaoNome: 'Recepção',
    },
    {
      nome: 'João Psicólogo',
      email: 'psicologo@caps.local',
      perfilAcesso: 'tecnico',
      funcaoNome: 'Psicólogo(a)',
    },
    {
      nome: 'Maria Coordenação',
      email: 'coordenacao@caps.local',
      perfilAcesso: 'coordenacao',
      funcaoNome: 'Coordenação',
    },
  ];

  for (const p of profissionais) {
    const funcao = await prisma.funcaoProfissional.findUniqueOrThrow({
      where: { nome: p.funcaoNome },
    });
    await prisma.profissional.upsert({
      where: { email: p.email },
      update: { senhaHash, ativo: true, perfilAcesso: p.perfilAcesso },
      create: {
        nome: p.nome,
        email: p.email,
        perfilAcesso: p.perfilAcesso,
        funcaoId: funcao.id,
        senhaHash,
      },
    });
  }

  console.log('Seed executado com sucesso!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });