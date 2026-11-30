import { Link } from 'react-router-dom';
import {
  Activity,
  CalendarPlus,
  CalendarX2,
  FileText,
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
import {
  alertasCAF,
  dataLonga,
  fmtDataHoraCurta,
  fmtHora,
  inicioDoDia,
  mesmoDia,
  somarDias,
  toneDoStatus,
} from '../../compartilhado/utils/format';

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
  const { usuario, hoje, pacientes, agendamentos, abrirAgendamento, abrirCadastro } = useData();

  const nomePaciente = (id: string): string => pacientes.find((p) => p.id === id)?.nome ?? '—';
  const primeiroNome = usuario.primeiroNome;

  const atendimentosHoje = agendamentos
    .filter((a) => mesmoDia(new Date(a.dataHora), hoje))
    .sort((a, b) => a.dataHora.localeCompare(b.dataHora));
  const realizados = atendimentosHoje.filter((a) => a.status === 'Realizado').length;

  const limite = inicioDoDia(somarDias(hoje, -7));
  const faltas = agendamentos
    .filter((a) => a.status === 'Faltou' && !a.remarcada && new Date(a.dataHora) >= limite)
    .sort((a, b) => b.dataHora.localeCompare(a.dataHora));

  const emCrise = pacientes.filter((p) => p.situacao === 'crise').length;
  const alertas = alertasCAF(pacientes);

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
        <StatCard rotulo="Atendimentos hoje" valor={atendimentosHoje.length} detalhe={`${realizados} realizados`} icone={Activity} />
        <StatCard rotulo="Faltas (7 dias)" valor={faltas.length} detalhe="aguardando remarcação" icone={CalendarX2} />
        <StatCard rotulo="Pacientes em crise" valor={emCrise} detalhe={`de ${pacientes.length} em acompanhamento`} icone={TriangleAlert} />
        <StatCard rotulo="Alertas do CAF" valor={alertas.length} detalhe="medicação não retirada / em falta" icone={Pill} />
      </section>

      <div className="painel-grid">
        <div className="stack">
          <section className="card">
            <div className="card__head">
              <h2 className="card__title">Agenda de hoje</h2>
              <Link to="/agenda" className="link-mono">Ver agenda →</Link>
            </div>
            {atendimentosHoje.length === 0 ? (
              <p className="empty">Nenhum atendimento hoje.</p>
            ) : (
              <ul className="list">
                {atendimentosHoje.map((a) => (
                  <li key={a.id} className="list__row">
                    <span className="mono">{fmtHora(a.dataHora)}</span>
                    <Link to={`/pacientes/${a.pacienteId}`} className="list__main">
                      {nomePaciente(a.pacienteId)}
                    </Link>
                    <span className="muted">{a.profissional}</span>
                    <Badge tone={toneDoStatus(a.status)}>{a.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2 className="card__title">Faltas para remarcar</h2>
            <p className="card__hint">Remarque na hora, sem pedir que o paciente volte outro dia.</p>
            {faltas.length === 0 ? (
              <p className="empty">Nenhuma falta pendente.</p>
            ) : (
              <ul className="list">
                {faltas.map((a) => (
                  <li key={a.id} className="list__row">
                    <span className="mono">{fmtDataHoraCurta(a.dataHora)}</span>
                    <Link to={`/pacientes/${a.pacienteId}`} className="list__main">
                      {nomePaciente(a.pacienteId)}
                    </Link>
                    <button
                      className="btn btn--small"
                      onClick={() => abrirAgendamento({ pacienteId: a.pacienteId, remarcaDeId: a.id })}
                    >
                      Remarcar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="card">
            <h2 className="card__title">Ações rápidas</h2>
            <div className="quick-actions">
              <button className="quick" onClick={() => abrirAgendamento()}>
                <CalendarPlus size={18} />
                <span><strong>Novo agendamento</strong><small>Agenda única do CAPS</small></span>
              </button>
              <button className="quick" onClick={abrirCadastro}>
                <UserPlus size={18} />
                <span><strong>Cadastrar paciente</strong><small>Acolhimento de novo paciente</small></span>
              </button>
              <Link className="quick" to="/ficha-admissao">
                <FileText size={18} />
                <span><strong>Ficha de admissão</strong><small>Acolhimento inicial CAPS</small></span>
              </Link>
              <Link className="quick" to="/pacientes">
                <Users size={18} />
                <span><strong>Ver pacientes</strong><small>Situação e PTS</small></span>
              </Link>
            </div>
          </section>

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