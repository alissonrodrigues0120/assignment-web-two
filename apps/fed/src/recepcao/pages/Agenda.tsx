import { useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import Badge from '../../compartilhado/components/Badge';
import PageHeader from '../../compartilhado/components/PageHeader';
import { PROFISSIONAIS, STATUS_AGENDAMENTO, TIPOS } from '../../compartilhado/data/mockData';
import {
  fmtDataHoraCurta,
  inicioDoDia,
  normalizar,
  somarDias,
  toneDoStatus,
  toneDoTipo,
} from '../../compartilhado/utils/format';
import type { Agendamento, Paciente } from '../../compartilhado/types';

type Periodo = 'hoje' | 'prox7' | 'todos';

const PERIODOS: { id: Periodo; rotulo: string }[] = [
  { id: 'hoje', rotulo: 'Hoje' },
  { id: 'prox7', rotulo: 'Próx. 7 Dias' },
  { id: 'todos', rotulo: 'Todos' },
];
const POR_PAGINA = 10;

interface AgendamentoComPaciente extends Agendamento {
  paciente?: Paciente;
}

export default function Agenda() {
  const { agendamentos, pacientes, hoje, abrirAgendamento } = useData();
  const navigate = useNavigate();

  const [periodo, setPeriodo] = useState<Periodo>('prox7');
  const [busca, setBusca] = useState('');
  const [profissional, setProfissional] = useState('');
  const [tipo, setTipo] = useState('');
  const [status, setStatus] = useState('');
  const [pagina, setPagina] = useState(1);

  const filtrados = useMemo<AgendamentoComPaciente[]>(() => {
    const ini = inicioDoDia(hoje);
    const fimHoje = somarDias(ini, 1);
    const fim7 = somarDias(ini, 8);
    const q = normalizar(busca.trim());

    return agendamentos
      .map((a): AgendamentoComPaciente => ({ ...a, paciente: pacientes.find((p) => p.id === a.pacienteId) }))
      .filter((a) => {
        const d = new Date(a.dataHora);
        if (periodo === 'hoje' && !(d >= ini && d < fimHoje)) return false;
        if (periodo === 'prox7' && !(d >= ini && d < fim7)) return false;
        if (profissional && a.profissional !== profissional) return false;
        if (tipo && a.tipo !== tipo) return false;
        if (status && a.status !== status) return false;
        if (q && !normalizar(`${a.paciente?.nome ?? ''} ${a.paciente?.codigo ?? ''}`).includes(q)) return false;
        return true;
      })
      .sort((a, b) =>
        periodo === 'todos' ? b.dataHora.localeCompare(a.dataHora) : a.dataHora.localeCompare(b.dataHora)
      );
  }, [agendamentos, pacientes, hoje, periodo, busca, profissional, tipo, status]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const visiveis = filtrados.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA);

  const comReset =
    (setter: (valor: string) => void) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setter(e.target.value);
      setPagina(1);
    };

  return (
    <>
      <PageHeader
        eyebrow="Gerenciamento"
        title="Agenda"
        subtitle={`${filtrados.length} agendamento${filtrados.length === 1 ? '' : 's'} encontrado${filtrados.length === 1 ? '' : 's'}`}
        actions={
          <>
            <span className="pager-chip">Página {paginaAtual} de {totalPaginas}</span>
            <button className="btn btn--primary" onClick={() => abrirAgendamento()}>
              <Plus size={16} /> Novo agendamento
            </button>
          </>
        }
      />

      <section className="card filters">
        <div className="segmented" role="tablist" aria-label="Período">
          {PERIODOS.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={periodo === p.id}
              className={periodo === p.id ? 'is-active' : ''}
              onClick={() => { setPeriodo(p.id); setPagina(1); }}
            >
              {p.rotulo}
            </button>
          ))}
        </div>

        <label className="search search--grow">
          <Search size={16} />
          <input
            placeholder="Buscar paciente ou código"
            value={busca}
            onChange={comReset(setBusca)}
          />
        </label>

        <select aria-label="Profissional" value={profissional} onChange={comReset(setProfissional)}>
          <option value="">Todos os profissionais</option>
          {PROFISSIONAIS.map((p) => <option key={p.id}>{p.nome}</option>)}
        </select>
        <select aria-label="Tipo de atendimento" value={tipo} onChange={comReset(setTipo)}>
          <option value="">Todos os tipos</option>
          {TIPOS.map((t) => <option key={t.id}>{t.id}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={comReset(setStatus)}>
          <option value="">Todos os status</option>
          {STATUS_AGENDAMENTO.map((s) => <option key={s}>{s}</option>)}
        </select>
      </section>

      <section className="card table-card">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Data / Hora</th>
                <th>Profissional</th>
                <th>Sala</th>
                <th>Tipo</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">Nenhum agendamento com esses filtros.</td>
                </tr>
              ) : (
                visiveis.map((a) => (
                  <tr key={a.id} onClick={() => navigate(`/pacientes/${a.pacienteId}`)} className="is-clickable">
                    <td>
                      <strong>{a.paciente?.nome ?? '—'}</strong>
                      <span className="table__sub">{a.paciente?.codigo}</span>
                    </td>
                    <td className="mono">{fmtDataHoraCurta(a.dataHora)}</td>
                    <td>{a.profissional}</td>
                    <td>{a.sala}</td>
                    <td><Badge tone={toneDoTipo(a.tipo)}>{a.tipo}</Badge></td>
                    <td><Badge tone={toneDoStatus(a.status)}>{a.status}</Badge></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPaginas > 1 && (
          <footer className="table-footer">
            <button className="btn btn--small" disabled={paginaAtual === 1} onClick={() => setPagina(paginaAtual - 1)}>
              Anterior
            </button>
            <button className="btn btn--small" disabled={paginaAtual === totalPaginas} onClick={() => setPagina(paginaAtual + 1)}>
              Próxima
            </button>
          </footer>
        )}
      </section>
    </>
  );
}
