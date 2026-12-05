import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, UserPlus } from 'lucide-react';
import Badge from '../../compartilhado/components/Badge';
import PageHeader from '../../compartilhado/components/PageHeader';
import { normalizar } from '../../compartilhado/utils/format';
import {
  ApiError,
  carregarPacientesRecepcao,
  type EstadoPaciente,
  type PacienteCard,
} from '../../lib/api';

type FiltroSituacao = 'todos' | EstadoPaciente;

const ROTULOS_SITUACAO: Record<EstadoPaciente, string> = {
  crise: 'Em crise',
  atencao: 'Atenção',
  estavel: 'Estável',
};

const CHIPS: { id: FiltroSituacao; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'crise', rotulo: 'Em crise' },
  { id: 'atencao', rotulo: 'Atenção' },
  { id: 'estavel', rotulo: 'Estável' },
];

function formatarData(data?: string | null): string {
  if (!data) return 'Não informado';
  const [ano, mes, dia] = data.slice(0, 10).split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : 'Não informado';
}

export default function Pacientes() {
  const navigate = useNavigate();
  const [pacientes, setPacientes] = useState<PacienteCard[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<FiltroSituacao>('todos');
  const [busca, setBusca] = useState('');

  useEffect(() => {
    let ativo = true;
    carregarPacientesRecepcao()
      .then((resultado) => {
        if (ativo) setPacientes(resultado);
      })
      .catch((e: unknown) => {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : 'Não foi possível carregar os pacientes.');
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
  }, [navigate]);

  const contagem = useMemo(() => {
    const c: Record<FiltroSituacao, number> = {
      todos: pacientes.length,
      crise: 0,
      atencao: 0,
      estavel: 0,
    };
    pacientes.forEach((p) => {
      if (p.situacao) c[p.situacao] += 1;
    });
    return c;
  }, [pacientes]);

  const lista = useMemo(() => {
    const q = normalizar(busca.trim());
    return pacientes.filter((p) => {
      if (filtro !== 'todos' && p.situacao !== filtro) return false;
      if (!q) return true;
      return normalizar(`${p.nome} ${p.nomeSocial ?? ''} ${p.numeroProntuario}`).includes(q);
    });
  }, [pacientes, filtro, busca]);

  return (
    <>
      <PageHeader
        eyebrow="Acompanhamento"
        title="Pacientes"
        subtitle={`${pacientes.length} pacientes cadastrados`}
        actions={
          <Link className="btn btn--primary" to="/ficha-admissao">
            <UserPlus size={16} /> Nova admissão
          </Link>
        }
      />

      <div className="toolbar">
        <div className="chips" role="tablist" aria-label="Situação">
          {CHIPS.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={filtro === c.id}
              className={`chip ${filtro === c.id ? 'is-active' : ''}`}
              onClick={() => setFiltro(c.id)}
            >
              {c.rotulo} · {contagem[c.id]}
            </button>
          ))}
        </div>
        <label className="search card">
          <Search size={16} />
          <input
            placeholder="Nome ou número do prontuário"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </label>
      </div>

      {carregando ? (
        <p className="empty" role="status">Carregando pacientes...</p>
      ) : erro ? (
        <p className="form__error" role="alert">{erro}</p>
      ) : lista.length === 0 ? (
        <p className="empty">Nenhum paciente encontrado.</p>
      ) : (
        <div className="patient-grid">
          {lista.map((p) => {
            const nomeExibido = p.nomeSocial?.trim() || p.nome;
            return (
              <Link key={p.id} to={`/pacientes/${p.id}`} className="card patient-card">
                <div className="patient-card__top">
                  <div>
                    <h2 className="patient-card__name">{nomeExibido}</h2>
                    <span className="mono muted">{p.numeroProntuario}</span>
                  </div>
                  <Badge tone={p.situacao ?? 'neutro'}>
                    {p.situacao ? ROTULOS_SITUACAO[p.situacao] : 'Sem avaliação'}
                  </Badge>
                </div>
                <div className="patient-card__meta">
                  <div>
                    <span className="meta-label">Nascimento</span>
                    <span>{formatarData(p.dataNascimento)}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
