import { Link } from 'react-router-dom';
import {
  Pill,
  TriangleAlert,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import Badge from '../../compartilhado/components/Badge';
import PageHeader from '../../compartilhado/components/PageHeader';
import { CAF_LABEL } from '../../compartilhado/data/mockData';
import { alertasCAF, dataLonga } from '../../compartilhado/utils/format';

interface StatCardProps {
  rotulo: string;
  valor: number;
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
  const { usuario, hoje, pacientes, abrirCadastro } = useData();
  const primeiroNome = usuario.primeiroNome;

  const emCrise = pacientes.filter((p) => p.situacao === 'crise').length;
  const alertas = alertasCAF(pacientes);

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
        <StatCard rotulo="Alertas do CAF" valor={alertas.length} detalhe="medicação não retirada / em falta" icone={Pill} />
      </section>

      <div className="painel-grid">
        <div className="stack">
          <section className="card">
            <h2 className="card__title">Ações rápidas</h2>
            <div className="quick-actions">
              <button className="quick" onClick={abrirCadastro}>
                <UserPlus size={18} />
                <span><strong>Cadastrar paciente</strong><small>Acolhimento de novo paciente</small></span>
              </button>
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
            {alertas.length === 0 ? (
              <p className="empty">Nenhum alerta de medicação.</p>
            ) : (
              <ul className="alerts">
                {alertas.map((a) => (
                  <li key={`${a.pacienteId}-${a.medicamento}`}>
                    <div>
                      <Link to={`/pacientes/${a.pacienteId}`} className="alerts__name">{a.nome}</Link>
                      <span className="alerts__drug">{a.medicamento}</span>
                    </div>
                    <Badge tone={a.status}>{CAF_LABEL[a.status]}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
