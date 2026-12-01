import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import AvaliacaoEquipe from '../components/AvaliacaoEquipe';
import Badge from '../../compartilhado/components/Badge';
import PageHeader from '../../compartilhado/components/PageHeader';
import { CAF_LABEL, SITUACOES } from '../../compartilhado/data/mockData';
import { fmtDataHoraCurta, toneDoStatus, toneDoTipo } from '../../compartilhado/utils/format';

interface CampoProps {
  rotulo: string;
  children: ReactNode;
  mono?: boolean;
}

function Campo({ rotulo, children, mono }: CampoProps) {
  return (
    <div className="field-view">
      <span className="meta-label">{rotulo}</span>
      <span className={mono ? 'mono' : ''}>{children}</span>
    </div>
  );
}

export default function PacienteDetalhe() {
  const { id } = useParams<{ id: string }>();
  const { pacientes, agendamentos, abrirAgendamento } = useData();

  const paciente = pacientes.find((p) => p.id === id);

  if (!paciente) {
    return (
      <>
        <PageHeader title="Paciente não encontrado" subtitle="Esse cadastro não existe ou foi removido." />
        <Link to="/pacientes" className="link-mono"><ArrowLeft size={14} /> Voltar aos pacientes</Link>
      </>
    );
  }

  const historico = agendamentos
    .filter((a) => a.pacienteId === paciente.id)
    .sort((a, b) => b.dataHora.localeCompare(a.dataHora));
  const faltas = historico.filter((a) => a.status === 'Faltou').length;

  return (
    <>
      <PageHeader
        eyebrow="Ficha do paciente"
        title={paciente.nome}
        actions={
          <button className="btn btn--primary" onClick={() => abrirAgendamento({ pacienteId: paciente.id })}>
            <CalendarPlus size={16} /> Agendar
          </button>
        }
      >
        <Link to="/pacientes" className="link-mono back-link">
          <ArrowLeft size={14} /> Voltar aos pacientes
        </Link>
      </PageHeader>

      <div className="ficha-tags">
        <span className="badge badge--code">{paciente.codigo}</span>
        <Badge tone={paciente.situacao}>{SITUACOES[paciente.situacao]}</Badge>
      </div>

      <div className="ficha-grid">
        <div className="stack">
          <section className="card no-print">
            <h2 className="card__title card__title--rule">Dados do paciente</h2>
            <div className="data-grid">
              <Campo rotulo="Nascimento" mono>{paciente.nascimento} · {paciente.idade} anos</Campo>
              <Campo rotulo="Cartão SUS" mono>{paciente.sus}</Campo>
              <Campo rotulo="Telefone / WhatsApp">{paciente.telefone}</Campo>
              <Campo rotulo="Como chegou">{paciente.comoChegou}</Campo>
              <Campo rotulo="Atendimentos">{historico.length}</Campo>
              <Campo rotulo="Faltas">{faltas}</Campo>
            </div>
          </section>

          <section className="card no-print">
            <h2 className="card__title">Projeto Terapêutico Singular</h2>
            <p>{paciente.pts}</p>
          </section>

          <section className="card no-print">
            <h2 className="card__title">Histórico de atendimentos</h2>
            {historico.length === 0 ? (
              <p className="empty">Nenhum atendimento registrado.</p>
            ) : (
              <ul className="history">
                {historico.map((a) => (
                  <li key={a.id}>
                    <span className="mono">{fmtDataHoraCurta(a.dataHora)}</span>
                    <span className="history__who">{a.profissional}</span>
                    <span className="history__badges">
                      <Badge tone={toneDoTipo(a.tipo)}>{a.tipo}</Badge>
                      <Badge tone={toneDoStatus(a.status)}>{a.status}</Badge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

        </div>

        <div className="stack">
          <AvaliacaoEquipe paciente={paciente} />

          <section className="card no-print">
            <div className="card__head">
              <h2 className="card__title">Medicação · CAF</h2>
              <Badge tone="simulado">simulado</Badge>
            </div>
            {paciente.medicacoes.length === 0 ? (
              <p className="empty empty--tight">Sem medicação prescrita.</p>
            ) : (
              <ul className="meds">
                {paciente.medicacoes.map((m) => (
                  <li key={m.nome}>
                    <div>
                      <strong>{m.nome}</strong>
                      <span className="mono muted">{m.dose}</span>
                    </div>
                    <Badge tone={m.status}>{CAF_LABEL[m.status]}</Badge>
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
