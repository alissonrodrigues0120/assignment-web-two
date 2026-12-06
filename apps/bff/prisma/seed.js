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
  //    funcaoNome: quem realiza o tipo. null = qualquer função que atende.
  const tiposAtendimento = [
    { nome: 'Consulta psiquiátrica', duracaoMin: 30, funcaoNome: 'Psiquiatra' },
    { nome: 'Atendimento psicológico', duracaoMin: 50, funcaoNome: 'Psicólogo(a)' },
    { nome: 'Acolhimento', duracaoMin: 30, funcaoNome: null },
    { nome: 'Atendimento em grupo', duracaoMin: 60, funcaoNome: null },
    { nome: 'Oficina', duracaoMin: 60, funcaoNome: null },
    { nome: 'Visita domiciliar', duracaoMin: 60, funcaoNome: null },
  ];

  for (const { funcaoNome, ...t } of tiposAtendimento) {
    const funcao = funcaoNome
      ? await prisma.funcaoProfissional.findUniqueOrThrow({ where: { nome: funcaoNome } })
      : null;
    const funcaoId = funcao ? funcao.id : null;
    await prisma.tipoAtendimento.upsert({
      where: { nome: t.nome },
      // Atualiza a função também em bancos que já tinham rodado o seed antes.
      update: { funcaoId },
      create: { ...t, funcaoId },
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
    {
      // Único perfil que cadastra profissionais e edita escalas.
      nome: 'Carlos Administrador',
      email: 'admin@caps.local',
      perfilAcesso: 'admin',
      funcaoNome: 'Coordenação',
    },
    {
      nome: 'Paula Psicóloga',
      email: 'psicologa@caps.local',
      perfilAcesso: 'tecnico',
      funcaoNome: 'Psicólogo(a)',
    },
    {
      nome: 'Dra. Helena Costa',
      email: 'psiquiatra@caps.local',
      perfilAcesso: 'tecnico',
      funcaoNome: 'Psiquiatra',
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

  // 5. Escala semanal de quem atende (dia 0 = domingo ... 6 = sábado).
  //    Só cria para quem ainda não tem escala, para não apagar ajustes feitos
  //    pela tela de administração ao rodar o seed de novo.
  const hora = (hhmm) => new Date(`1970-01-01T${hhmm}:00.000Z`);
  const escalas = {
    'psicologo@caps.local': [1, 2, 3, 4, 5].map((dia) => [dia, '13:00', '17:00']),
    'psicologa@caps.local': [1, 2, 3, 4, 5].map((dia) => [dia, '08:00', '12:00']),
    'psiquiatra@caps.local': [
      [1, '08:00', '12:00'],
      [2, '13:00', '17:00'],
      [3, '08:00', '12:00'],
      [5, '08:00', '12:00'],
    ],
  };

  for (const [email, turnos] of Object.entries(escalas)) {
    const prof = await prisma.profissional.findUniqueOrThrow({
      where: { email },
      include: { _count: { select: { disponibilidades: true } } },
    });
    if (prof._count.disponibilidades > 0) continue;
    await prisma.disponibilidadeProfissional.createMany({
      data: turnos.map(([diaSemana, inicio, fim]) => ({
        profissionalId: prof.id,
        diaSemana,
        horaInicio: hora(inicio),
        horaFim: hora(fim),
      })),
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