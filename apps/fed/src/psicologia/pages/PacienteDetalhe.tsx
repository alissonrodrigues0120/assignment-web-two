import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil } from 'lucide-react';
import AvaliacaoEquipe from '../../compartilhado/components/AvaliacaoEquipe';
import Badge from '../../compartilhado/components/Badge';
import FolhaEvolucao from '../../compartilhado/components/FolhaEvolucao';
import PageHeader from '../../compartilhado/components/PageHeader';
import { SITUACOES } from '../../compartilhado/data/mockData';
import { buscarPaciente, type PacienteDetalhe } from '../../lib/api';
import type { Situacao } from '../../compartilhado/types';
import { fmtTelefone } from '../../compartilhado/utils/format';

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

function calcularIdade(dataNascimento?: string | null): string {
  if (!dataNascimento) return '–';
  const anos = Math.floor(
    (Date.now() - new Date(dataNascimento).getTime()) / (365.25 * 24 * 3600 * 1000)
  );
  return `${anos} anos`;
}

export default function PacienteDetalhe() {
  const { id } = useParams<{ id: string }>();
  const [paciente, setPaciente] = useState<PacienteDetalhe | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    if (!id) return;
    setCarregando(true);
    setErro(false);
    buscarPaciente(id)
      .then(setPaciente)
      .catch(() => setErro(true))
      .finally(() => setCarregando(false));
  }, [id]);

  if (carregando) return <p className="empty">Carregando...</p>;

  if (erro || !paciente) {
    return (
      <>
        <PageHeader title="Paciente não encontrado" subtitle="Esse cadastro não existe ou foi removido." />
        <Link to="/pacientes" className="link-mono"><ArrowLeft size={14} /> Voltar aos pacientes</Link>
      </>
    );
  }

  const situacaoAtual = [...paciente.situacoes]
    .sort((a, b) => b.dataAvaliacao.localeCompare(a.dataAvaliacao))[0]?.estado as Situacao | undefined;

  return (
    <>
      <PageHeader
        eyebrow="Ficha do paciente"
        title={paciente.nome}
        actions={
          <Link to={`/pacientes/${paciente.id}/editar`} className="btn">
            <Pencil size={16} /> Editar ficha
          </Link>
        }
      >
        <Link to="/pacientes" className="link-mono back-link">
          <ArrowLeft size={14} /> Voltar aos pacientes
        </Link>
      </PageHeader>

      <div className="ficha-tags">
        <span className="badge badge--code">{paciente.numeroProntuario}</span>
        {situacaoAtual && <Badge tone={situacaoAtual}>{SITUACOES[situacaoAtual]}</Badge>}
      </div>

      <div className="ficha-grid">
        <div className="stack">
          <section className="card no-print">
            <h2 className="card__title card__title--rule">Dados do paciente</h2>
            <div className="data-grid">
              <Campo rotulo="Nascimento" mono>
                {paciente.dataNascimento
                  ? `${new Date(paciente.dataNascimento).toLocaleDateString('pt-BR')} · ${calcularIdade(paciente.dataNascimento)}`
                  : '–'}
              </Campo>
              <Campo rotulo="Cartão SUS" mono>{paciente.cns ?? '–'}</Campo>
              <Campo rotulo="Telefone / WhatsApp">{fmtTelefone(paciente.telefone)}</Campo>
              <Campo rotulo="Como chegou">{paciente.admissoes[0]?.origem.nome ?? '–'}</Campo>
            </div>
          </section>

          <section className="card no-print">
            <h2 className="card__title">Projeto Terapêutico Singular</h2>
            <p>{paciente.pts[0]?.objetivos ?? 'Nenhum PTS registrado.'}</p>
          </section>

          <FolhaEvolucao paciente={paciente} />
        </div>

        <div className="stack">
          <AvaliacaoEquipe
            paciente={paciente}
            podeRegistrar
            onRegistrada={(nova) =>
              setPaciente((p) => (p ? { ...p, situacoes: [nova, ...p.situacoes] } : p))
            }
          />

          <section className="card no-print">
            <h2 className="card__title">Medicação</h2>
            {paciente.medicamentos.length === 0 ? (
              <p className="empty empty--tight">Sem medicação prescrita.</p>
            ) : (
              <ul className="meds">
                {paciente.medicamentos.map((m, i) => (
                  <li key={i}>
                    <div>
                      <strong>{m.medicamento.nome}</strong>
                      {m.medicamento.concentracao && (
                        <span className="mono muted"> {m.medicamento.concentracao}</span>
                      )}
                    </div>
                    {m.posologia && <span className="muted">{m.posologia}</span>}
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
