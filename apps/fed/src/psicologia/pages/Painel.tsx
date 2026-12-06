import { Link } from 'react-router-dom';
import {
  Activity,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import Badge from '../../compartilhado/components/Badge';
import PageHeader from '../../compartilhado/components/PageHeader';
import MeusAtendimentos, { contaNaAgenda } from '../../compartilhado/components/MeusAtendimentos';
import { dataLonga, mesmoDia } from '../../compartilhado/utils/format';

interface StatCardProps {
  rotulo: string;
  valor: number | string;
  detalhe: string;
  icone: LucideIcon;
}

function StatCard({ rotulo, valor, detalhe, icone: Icone }: StatCardProps) {
  return (
    <article className="card stat">
      <div className="stat__top">
        <span className="stat__label">{rotulo}</span>
        <span className="stat__icon"><Icone size={17} /></span>
      </div>
      <strong className="stat__value">{valor}</strong>
      <span className="stat__detail">{detalhe}</span>
    </article>
  );
}

export default function Painel() {
  const { usuario, hoje, pacientes, agendamentos } = useData();
  const primeiroNome = usuario.primeiroNome;

  // Compara pelo id do profissional logado (nomes podem se repetir).
  const ehMeu = (profissionalId: string) => profissionalId === usuario.profissionalId;

  const meusAgendamentos = agendamentos.filter((a) => ehMeu(a.profissionalId) && contaNaAgenda(a));
  const meusAtendimentosHoje = meusAgendamentos.filter((a) => mesmoDia(new Date(a.dataHora), hoje));

  const realizados = meusAtendimentosHoje.filter((a) => a.status === 'realizado').length;

  const meusPacientesIds = new Set(meusAgendamentos.map((a) => a.pacienteId));
  const meusPacientes = pacientes.filter((p) => meusPacientesIds.has(p.id));

  const emCrise = pacientes.filter((p) => p.situacao === 'crise').length;

  return (
    <>
      <PageHeader
        eyebrow="Painel de controle"
        title={
          <>
            Olá, <em>{primeiroNome}</em>
          </>
        }
        subtitle={dataLonga(hoje)}
      />

      <section className="stats" aria-label="Indicadores">
        <StatCard
          rotulo="Meus atendimentos hoje"
          valor={meusAtendimentosHoje.length}
          detalhe={`${realizados} realizados`}
          icone={Activity}
        />
        <StatCard
          rotulo="Pacientes em crise"
          valor={emCrise}
          detalhe={`de ${pacientes.length} em acompanhamento`}
          icone={TriangleAlert}
        />
        <StatCard
          rotulo="Alertas do CAF"
          valor="–"
          detalhe="CAF ainda não conectado"
          icone={TriangleAlert}
        />
      </section>

      <div className="painel-grid">
        <div className="stack">
          <MeusAtendimentos agendamentos={meusAgendamentos} hoje={hoje} />

          {meusPacientes.length > 0 && (
            <section className="card">
              <div className="card__head">
                <h2 className="card__title">Meus pacientes</h2>
                <Link to="/pacientes" className="link-mono">Ver todos →</Link>
              </div>
              <ul className="list">
                {meusPacientes.map((p) => (
                  <li key={p.id} className="list__row">
                    <Link to={`/pacientes/${p.id}`} className="list__main">
                      {p.nome}
                    </Link>
                    <span className="muted">{p.numeroProntuario}</span>
                    {p.situacao === 'crise' && <Badge tone="crise">Em crise</Badge>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="stack">
          <section className="card">
            <h2 className="card__title">Alertas do CAF</h2>
            <p className="empty">A integração com o CAF ainda não está disponível.</p>
          </section>
        </div>
      </div>
    </>
  );
}