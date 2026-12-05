import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Badge from '../../compartilhado/components/Badge';
import PageHeader from '../../compartilhado/components/PageHeader';
import { ApiError, buscarPaciente, type EstadoPaciente, type PacienteDetalhe as DadosPaciente } from '../../lib/api';

interface CampoProps {
  rotulo: string;
  children: ReactNode;
  mono?: boolean;
}

function Campo({ rotulo, children, mono }: CampoProps) {
  return (
    <div className="field-view">
      <span className="meta-label">{rotulo}</span>
      <span className={mono ? 'mono' : ''}>{children || 'Não informado'}</span>
    </div>
  );
}

const ROTULOS_SITUACAO: Record<EstadoPaciente, string> = {
  crise: 'Em crise',
  atencao: 'Atenção',
  estavel: 'Estável',
};

function formatarData(data?: string | null): string {
  if (!data) return 'Não informado';
  const [ano, mes, dia] = data.slice(0, 10).split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : 'Não informado';
}

function formatarDataHora(data?: string | null): string {
  if (!data) return 'Não informado';
  return new Date(data).toLocaleString('pt-BR');
}

function formatarEnum(valor?: string | null): string {
  if (!valor) return 'Não informado';
  return valor.replace(/_/g, ' ');
}

export default function PacienteDetalhe() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState<DadosPaciente | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    setPaciente(null);
    setErro(null);
    setCarregando(true);

    if (!id) {
      setErro('Identificador do paciente ausente.');
      setCarregando(false);
      return () => {
        ativo = false;
      };
    }

    buscarPaciente(id)
      .then((resultado) => {
        if (ativo) setPaciente(resultado);
      })
      .catch((e: unknown) => {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : 'Não foi possível carregar o prontuário.');
        if (e instanceof ApiError && e.status === 401) {
          navigate('/login', { replace: true });
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [id, navigate]);

  if (carregando) {
    return <PageHeader title="Carregando prontuário..." />;
  }

  if (erro || !paciente) {
    return (
      <>
        <PageHeader
          title={erro ? 'Não foi possível carregar o prontuário' : 'Paciente não encontrado'}
          subtitle={erro ?? 'Esse cadastro não existe ou foi removido.'}
        />
        <Link to="/pacientes" className="link-mono"><ArrowLeft size={14} /> Voltar aos pacientes</Link>
      </>
    );
  }

  const situacao = paciente.situacoes[0];
  const endereco = [paciente.endereco, paciente.bairro, paciente.cidade, paciente.uf]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <PageHeader
        eyebrow="Prontuário"
        title={paciente.nomeSocial?.trim() || paciente.nome}
        subtitle={`Número do prontuário: ${paciente.numeroProntuario}`}
      >
        <Link to="/pacientes" className="link-mono back-link">
          <ArrowLeft size={14} /> Voltar aos pacientes
        </Link>
      </PageHeader>

      <div className="ficha-tags">
        <span className="badge badge--code">{paciente.numeroProntuario}</span>
        {situacao ? (
          <Badge tone={situacao.estado}>{ROTULOS_SITUACAO[situacao.estado]}</Badge>
        ) : (
          <Badge tone="neutro">Sem avaliação</Badge>
        )}
      </div>

      <div className="ficha-grid">
        <div className="stack">
          <section className="card">
            <h2 className="card__title card__title--rule">Dados do paciente</h2>
            <div className="data-grid">
              <Campo rotulo="Nome civil">{paciente.nome}</Campo>
              <Campo rotulo="Nascimento" mono>{formatarData(paciente.dataNascimento)}</Campo>
              <Campo rotulo="Cartão SUS" mono>{paciente.cns}</Campo>
              <Campo rotulo="CPF" mono>{paciente.cpf}</Campo>
              <Campo rotulo="Filiação">{paciente.filiacao}</Campo>
              <Campo rotulo="Identidade de gênero">{formatarEnum(paciente.identidadeGenero)}</Campo>
              <Campo rotulo="Raça / cor">{formatarEnum(paciente.etniaCor)}</Campo>
              <Campo rotulo="Telefone">{paciente.telefone}</Campo>
              <Campo rotulo="Endereço">{endereco}</Campo>
            </div>
            {paciente.responsaveis.length > 0 && (
              <>
                <h3 className="card__title" style={{ marginTop: 24 }}>Responsáveis</h3>
                <ul className="history">
                  {paciente.responsaveis.map((responsavel) => (
                    <li key={responsavel.id}>
                      <span>
                        <strong>{responsavel.nome}</strong>
                        {responsavel.parentesco && <span className="muted"> · {responsavel.parentesco}</span>}
                      </span>
                      {responsavel.telefone && <span className="mono">{responsavel.telefone}</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="card">
            <h2 className="card__title">Admissões</h2>
            {paciente.admissoes.length === 0 ? (
              <p className="empty empty--tight">Nenhuma admissão registrada.</p>
            ) : (
              <ul className="history">
                {paciente.admissoes.map((admissao) => (
                  <li key={admissao.id}>
                    <div>
                      <strong>{admissao.origem?.nome ?? 'Origem não informada'}</strong>
                      <span className="table__sub">{formatarData(admissao.dataAdmissao)}</span>
                      {admissao.queixaPrincipal && <p>{admissao.queixaPrincipal}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2 className="card__title">Situação atual</h2>
            {situacao ? (
              <div className="data-grid">
                <Campo rotulo="Situação">
                  <Badge tone={situacao.estado}>{ROTULOS_SITUACAO[situacao.estado]}</Badge>
                </Campo>
                <Campo rotulo="Avaliada em">{formatarDataHora(situacao.dataAvaliacao)}</Campo>
                <Campo rotulo="Retorno sugerido">{formatarData(situacao.retornoSugeridoEm)}</Campo>
                <Campo rotulo="Justificativa">{situacao.justificativa}</Campo>
              </div>
            ) : (
              <p className="empty empty--tight">Nenhuma avaliação de situação registrada.</p>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="card">
            <h2 className="card__title">Projeto Terapêutico Singular</h2>
            {paciente.pts.length === 0 ? (
              <p className="empty empty--tight">Nenhum PTS ativo registrado.</p>
            ) : (
              paciente.pts.map((pts) => (
                <div key={pts.id}>
                  <Campo rotulo="Iniciado em">{formatarData(pts.dataInicio)}</Campo>
                  <Campo rotulo="Objetivos">{pts.objetivos}</Campo>
                  {pts.atualizacoes.length > 0 && (
                    <ul className="history">
                      {pts.atualizacoes.map((atualizacao) => (
                        <li key={atualizacao.id}>
                          <div>
                            <span className="table__sub">{formatarDataHora(atualizacao.dataRegistro)}</span>
                            <p>{atualizacao.descricao}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))
            )}
          </section>

          <section className="card">
            <h2 className="card__title">Medicamentos prescritos</h2>
            {paciente.medicamentos.length === 0 ? (
              <p className="empty empty--tight">Nenhum medicamento registrado.</p>
            ) : (
              <ul className="meds">
                {paciente.medicamentos.map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.medicamento.nome}</strong>
                      <span className="mono muted">
                        {[item.medicamento.concentracao, item.posologia].filter(Boolean).join(' · ') || 'Posologia não informada'}
                      </span>
                    </div>
                    <Badge tone={item.ativo ? 'estavel' : 'neutro'}>
                      {item.ativo ? 'Em uso' : 'Encerrado'}
                    </Badge>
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
