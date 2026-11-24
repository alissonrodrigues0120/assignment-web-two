import bcrypt from 'bcryptjs';
import { prisma } from './client';

async function main() {
  // Função do profissional (reaproveita se já existir)
  const funcao =
    (await prisma.funcaoProfissional.findFirst({ where: { nome: 'Recepção' } })) ??
    (await prisma.funcaoProfissional.create({ data: { nome: 'Recepção' } }));

  // Usuário de teste: recepcao@caps.gov.br / CAPS123
  const senhaHash = await bcrypt.hash('CAPS123', 10);
  await prisma.profissional.upsert({
    where: { email: 'recepcao@caps.gov.br' },
    update: { senhaHash, ativo: true, perfilAcesso: 'recepcao' },
    create: {
      nome: 'Joana Ribeiro',
      email: 'recepcao@caps.gov.br',
      senhaHash,
      perfilAcesso: 'recepcao',
      ativo: true,
      funcaoId: funcao.id,
    },
  });

  // Origens de encaminhamento (só cria as que faltam)
  const origens: [string, boolean][] = [
    ['Demanda espontânea', false],
    ['ESF', false],
    ['Hospital', false],
    ['UPA', false],
    ['Justiça', true],
    ['CRAS/CREAS', false],
    ['Escola', false],
    ['Outro', false],
  ];
  for (const [nome, exigeDocumento] of origens) {
    const existe = await prisma.origemEncaminhamento.findFirst({ where: { nome } });
    if (!existe) {
      await prisma.origemEncaminhamento.create({ data: { nome, exigeDocumento } });
    }
  }

  console.log('✅ Seed concluído: recepcao@caps.gov.br / CAPS123');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());