import { Link } from 'react-router-dom';
import Badge from './Badge';
import type { Agendamento } from '../types';
import { fmtDataCurta, fmtHora, mesmoDia, rotuloStatus, toneDoStatus } from '../utils/format';

// Atendimentos que de fato vão (ou foram) acontecer: cancelados e remarcados saem da lista.
export const contaNaAgenda = (a: Agendamento) => a.status !== 'cancelado' && a.status !== 'remarcado';

interface MeusAtendimentosProps {
  agendamentos: Agendamento[]; // já filtrados pelo profissional logado
  hoje: Date;
  dias?: number;
}

function Linha({ a, comData }: { a: Agendamento; comData?: boolean }) {
  return (
    <li className="list__row">
      <span className="mono">
        {comData && `${fmtDataCurta(a.dataHora)} `}
        {fmtHora(a.dataHora)}
      </span>
      <Link to={`/pacientes/${a.pacienteId}`} className="list__main">
        {a.pacienteNome}
      </Link>
      <span className="muted">
        {a.tipo}
        {a.sala && ` · ${a.sala}`}
      </span>
      <Badge tone={toneDoStatus(a.status)}>{rotuloStatus(a.status)}</Badge>
    </li>
  );
}

// Visão visual (sem regra de negócio): "Hoje" e "Próximos N dias" do profissional.
export default function MeusAtendimentos({ agendamentos, hoje, dias = 7 }: MeusAtendimentosProps) {
  const ordenados = agendamentos.filter(contaNaAgenda).sort((a, b) => a.dataHora.localeCompare(b.dataHora));

  const deHoje = ordenados.filter((a) => mesmoDia(new Date(a.dataHora), hoje));

  const amanha = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1);
  const limite = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1 + dias);
  const proximos = ordenados.filter((a) => {
    const d = new Date(a.dataHora);
    return d >= amanha && d < limite;
  });

  return (
    <>
      <section className="card">
        <h2 className="card__title">Meus atendimentos de hoje</h2>
        {deHoje.length === 0 ? (
          <p className="empty">Nenhum paciente agendado para você hoje.</p>
        ) : (
          <ul className="list">
            {deHoje.map((a) => <Linha key={a.id} a={a} />)}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="card__title">Próximos {dias} dias</h2>
        {proximos.length === 0 ? (
          <p className="empty">Nenhum atendimento agendado nos próximos {dias} dias.</p>
        ) : (
          <ul className="list">
            {proximos.map((a) => <Linha key={a.id} a={a} comData />)}
          </ul>
        )}
      </section>
    </>
  );
}
