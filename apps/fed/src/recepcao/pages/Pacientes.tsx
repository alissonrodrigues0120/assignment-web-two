import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserPlus } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import Badge from '../../compartilhado/components/Badge';
import PageHeader from '../../compartilhado/components/PageHeader';
import { CAF_LABEL, SITUACOES } from '../../compartilhado/data/mockData';
import { fmtDataHoraCurta, normalizar, resumoCAF } from '../../compartilhado/utils/format';
import type { Agendamento, Situacao } from '../../compartilhado/types';

type FiltroSituacao = 'todos' | Situacao;

const CHIPS: { id: FiltroSituacao; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'crise', rotulo: 'Em crise' },
  { id: 'atencao', rotulo: 'Atenção' },
  { id: 'estavel', rotulo: 'Estável' },
  { id: 'alta', rotulo: 'Alta' },
];

export default function Pacientes() {
  const { pacientes, agendamentos, hoje, abrirCadastro } = useData();
  const [filtro, setFiltro] = useState<FiltroSituacao>('todos');
  const [busca, setBusca] = useState('');

  const contagem = useMemo(() => {
    const c: Record<FiltroSituacao, number> = {
      todos: pacientes.length,
      crise: 0,
      atencao: 0,
      estavel: 0,
      alta: 0,
    };
    pacientes.forEach((p) => { c[p.situacao] += 1; });
    return c;
  }, [pacientes]);

  const proximoAtendimento = (pacienteId: string): Agendamento | undefined =>
    agendamentos
      .filter((a) => a.pacienteId === pacienteId && a.status === 'Agendado' && new Date(a.dataHora) >= hoje)
      .sort((a, b) => a.dataHora.localeCompare(b.dataHora))[0];

  const lista = useMemo(() => {
    const q = normalizar(busca.trim());
    return pacientes.filter((p) => {
      if (filtro !== 'todos' && p.situacao !== filtro) return false;
      if (!q) return true;
      return normalizar(`${p.nome} ${p.codigo} ${p.sus}`).includes(q) ||
        p.sus.replace(/\s/g, '').includes(q.replace(/\s/g, ''));
    });
  }, [pacientes, filtro, busca]);

  return (
    <>
      <PageHeader
        eyebrow="Acompanhamento"
        title="Pacientes"
        subtitle={`${pacientes.length} pacientes cadastrados`}
        actions={
          <button className="btn btn--primary" onClick={abrirCadastro}>
            <UserPlus size={16} /> Cadastrar paciente
          </button>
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
            placeholder="Nome, prontuário ou CNS"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </label>
      </div>

      {lista.length === 0 ? (
        <p className="empty">Nenhum paciente encontrado.</p>
      ) : (
        <div className="patient-grid">
          {lista.map((p) => {
            const caf = resumoCAF(p);
            const prox = proximoAtendimento(p.id);
            return (
              <Link key={p.id} to={`/pacientes/${p.id}`} className="card patient-card">
                <div className="patient-card__top">
                  <div>
                    <h2 className="patient-card__name">{p.nome}</h2>
                    <span className="mono muted">{p.codigo} · {p.idade} anos</span>
                  </div>
                  <Badge tone={p.situacao}>{SITUACOES[p.situacao]}</Badge>
                </div>
                <div className="patient-card__meta">
                  <div>
                    <span className="meta-label">Próximo atendimento</span>
                    <span>{prox ? fmtDataHoraCurta(prox.dataHora) : '–'}</span>
                  </div>
                  <div>
                    <span className="meta-label">CAF</span>
                    {caf ? <Badge tone={caf}>{CAF_LABEL[caf]}</Badge> : <span>Sem medicação</span>}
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
