import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserPlus } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import Badge from '../../compartilhado/components/Badge';
import PageHeader from '../../compartilhado/components/PageHeader';
import { SITUACOES } from '../../compartilhado/data/mockData';
import { normalizar } from '../../compartilhado/utils/format';
import type { Situacao } from '../../compartilhado/types';

type FiltroSituacao = 'todos' | Situacao;

const CHIPS: { id: FiltroSituacao; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'crise', rotulo: 'Em crise' },
  { id: 'atencao', rotulo: 'Atenção' },
  { id: 'estavel', rotulo: 'Estável' },
  { id: 'alta', rotulo: 'Alta' },
];

function calcularIdade(dataNascimento?: string | null): string {
  if (!dataNascimento) return '–';
  const anos = Math.floor(
    (Date.now() - new Date(dataNascimento).getTime()) / (365.25 * 24 * 3600 * 1000)
  );
  return `${anos} anos`;
}

export default function Pacientes() {
  const { pacientes, carregandoPacientes, abrirCadastro } = useData();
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
    pacientes.forEach((p) => {
      const sit = p.situacao as Situacao | null;
      if (sit && sit in c) c[sit] += 1;
    });
    return c;
  }, [pacientes]);

  const lista = useMemo(() => {
    const q = normalizar(busca.trim());
    return pacientes.filter((p) => {
      if (filtro !== 'todos' && p.situacao !== filtro) return false;
      if (!q) return true;
      return normalizar(`${p.nome} ${p.numeroProntuario}`).includes(q);
    });
  }, [pacientes, filtro, busca]);

  if (carregandoPacientes) {
    return <p className="empty">Carregando pacientes…</p>;
  }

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
            placeholder="Nome ou prontuário"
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
            const sit = p.situacao as Situacao | null;
            return (
              <Link key={p.id} to={`/pacientes/${p.id}`} className="card patient-card">
                <div className="patient-card__top">
                  <div>
                    <h2 className="patient-card__name">{p.nome}</h2>
                    <span className="mono muted">{p.numeroProntuario} · {calcularIdade(p.dataNascimento)}</span>
                  </div>
                  {sit && <Badge tone={sit}>{SITUACOES[sit]}</Badge>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
