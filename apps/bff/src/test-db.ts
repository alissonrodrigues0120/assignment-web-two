// src/test-db.ts
import { prisma } from './client';

async function main() {
  console.log('🔄 Testando conexão e consultas ao banco do CAPS...');

  // 1. Buscar funções profissionais cadastradas
  const funcoes = await prisma.funcaoProfissional.findMany();
  console.log('📋 Funções Profissionais encontradas:', funcoes);

  // 2. Buscar tipos de atendimento
  const tipos = await prisma.tipoAtendimento.findMany();
  console.log('📋 Tipos de Atendimento encontrados:', tipos);

  console.log('✅ Teste concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('❌ Erro no teste:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });