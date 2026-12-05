import { Link } from 'react-router-dom';
import {
  TriangleAlert,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import PageHeader from '../../compartilhado/components/PageHeader';
import { dataLonga } from '../../compartilhado/utils/format';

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
  const { usuario, hoje, pacientes } = useData();
  const primeiroNome = usuario.primeiroNome;

  const emCrise = pacientes.filter((p) => p.situacao === 'crise').length;

  return (
    <>
      <PageHeader
        eyebrow="Painel de controle · Psiquiatria"
        title={
          <>
            Olá, <em>{primeiroNome}</em>
          </>
        }
        subtitle={dataLonga(hoje)}
      />

      <section className="stats" aria-label="Indicadores">
        <StatCard rotulo="Pacientes em crise" valor={emCrise} detalhe={`de ${pacientes.length} em acompanhamento`} icone={TriangleAlert} />
        <StatCard rotulo="Alertas do CAF" valor="–" detalhe="CAF ainda não conectado" icone={TriangleAlert} />
      </section>

      <div className="painel-grid">
        <div className="stack">
          <section className="card">
            <h2 className="card__title">Ações rápidas</h2>
            <div className="quick-actions">
              <Link className="quick" to="/ficha-admissao">
                <UserPlus size={18} />
                <span><strong>Cadastrar paciente</strong><small>Acolhimento de novo paciente</small></span>
              </Link>
              <Link className="quick" to="/pacientes">
                <Users size={18} />
                <span><strong>Ver pacientes</strong><small>Situação, medicação e PTS</small></span>
              </Link>
            </div>
          </section>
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
